'use strict';

// Firebase Cloud Functions v2. This module is intentionally separate from
// the existing race/ game. It listens only to race3d answer events.
const { onValueCreated } = require('firebase-functions/v2/database');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const logger = require('firebase-functions/logger');
const admin = require('firebase-admin');

if (!admin.apps.length) admin.initializeApp();
const db = admin.database();

const TEACHER_EMAIL = 'sparklv12026@gmail.com';

exports.createRace3dRoom = onCall({ region: 'asia-southeast1' }, async (request) => {
  if (!request.auth || request.auth.token.email !== TEACHER_EMAIL) {
    throw new HttpsError('permission-denied', 'Chỉ tài khoản giáo viên được tạo phòng.');
  }
  const input = request.data || {};
  const title = String(input.title || 'Chạy đua 3D').slice(0, 100);
  const durationSeconds = Math.max(60, Math.min(1800, Number(input.durationSeconds) || 600));
  const questions = input.questions;
  if (!Array.isArray(questions) || questions.length < 1 || questions.length > 100) {
    throw new HttpsError('invalid-argument', 'Cần từ 1 đến 100 câu hỏi.');
  }
  const cleanQuestions = [];
  const privateAnswers = {};
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i] || {};
    const prompt = String(q.q || '').trim().slice(0, 500);
    const choices = Array.isArray(q.a) ? q.a.map(v => String(v).slice(0, 250)).slice(0, 6) : [];
    const correctIndex = Number(q.ok);
    if (!prompt || choices.length < 2 || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= choices.length) {
      throw new HttpsError('invalid-argument', `Câu ${i + 1} chưa hợp lệ.`);
    }
    cleanQuestions.push({ q: prompt, a: choices });
    privateAnswers[i] = correctIndex;
  }
  let code = '';
  for (let attempt = 0; attempt < 8; attempt++) {
    code = String(Math.floor(10000 + Math.random() * 90000));
    const ref = db.ref(`race3d/sessions/${code}`);
    const result = await ref.transaction(current => {
      if (current) return; // abort if the random code already exists
      return { title, status: 'waiting', durationSeconds, createdAt: admin.database.ServerValue.TIMESTAMP,
        questions: cleanQuestions, questionCount: cleanQuestions.length, teamNames: { blue: 'Đội Xanh', red: 'Đội Đỏ' }, teams: {} };
    });
    if (result.committed) {
      await db.ref(`race3d/privateAnswers/${code}`).set(privateAnswers);
      return { code, title, questionCount: cleanQuestions.length };
    }
  }
  throw new HttpsError('resource-exhausted', 'Chưa tạo được mã phòng. Thử lại.');
});


exports.joinRace3dRoom = onCall({ region: 'asia-southeast1' }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Hãy đăng nhập trước khi vào phòng.');
  const data = request.data || {};
  const code = String(data.code || '');
  const name = String(data.name || '').trim().slice(0, 50);
  const teamId = String(data.teamId || '');
  if (!/^\d{5}$/.test(code) || !name || !['blue', 'red'].includes(teamId)) {
    throw new HttpsError('invalid-argument', 'Mã phòng, tên hoặc đội chưa hợp lệ.');
  }
  const ref = db.ref(`race3d/sessions/${code}`);
  const snap = await ref.get();
  const session = snap.val();
  if (!session || session.status === 'finished') throw new HttpsError('not-found', 'Phòng không tồn tại hoặc đã kết thúc.');
  if (session.status === 'running' && !session.teams?.[request.auth.uid]) {
    throw new HttpsError('failed-precondition', 'Cuộc đua đã bắt đầu, không thể tham gia muộn.');
  }
  await ref.child('teams').child(request.auth.uid).set(teamId);
  await db.ref(`race3d/players/${code}/${request.auth.uid}`).update({
    name, teamId, joinedAt: admin.database.ServerValue.TIMESTAMP
  });
  return { code, teamId, teamName: session.teamNames?.[teamId] || teamId };
});

exports.setRace3dRoomStatus = onCall({ region: 'asia-southeast1' }, async (request) => {
  if (!request.auth || request.auth.token.email !== TEACHER_EMAIL) {
    throw new HttpsError('permission-denied', 'Chỉ tài khoản giáo viên được điều khiển phòng.');
  }
  const code = String((request.data || {}).code || '');
  const status = String((request.data || {}).status || '');
  if (!/^\d{5}$/.test(code) || !['running', 'finished'].includes(status)) {
    throw new HttpsError('invalid-argument', 'Mã phòng hoặc trạng thái không hợp lệ.');
  }
  const ref = db.ref(`race3d/sessions/${code}`);
  const snap = await ref.get();
  if (!snap.exists()) throw new HttpsError('not-found', 'Không tìm thấy phòng.');
  const currentStatus = snap.val().status;
  if (status === 'running' && currentStatus !== 'waiting') throw new HttpsError('failed-precondition', 'Phòng chỉ có thể bắt đầu một lần khi đang chờ.');
  if (status === 'finished' && currentStatus === 'finished') return { code, status };
  const updates = { status };
  if (status === 'running') {
    updates.startedAt = admin.database.ServerValue.TIMESTAMP;
    updates.endsAt = Date.now() + Math.max(60, Number(snap.val().durationSeconds) || 600) * 1000;
  } else {
    updates.finishedAt = admin.database.ServerValue.TIMESTAMP;
  }
  await ref.update(updates);
  return { code, status };
});

function safeKey(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value);
}

exports.scoreRace3dAnswer = onValueCreated(
  {
    ref: '/race3d/answers/{code}/{uid}/{answerId}',
    region: 'asia-southeast1',
    retry: true
  },
  async (event) => {
    const { code, uid, answerId } = event.params;
    if (!safeKey(code) || !safeKey(uid) || !safeKey(answerId)) {
      logger.warn('Rejected malformed race3d key', event.params);
      return;
    }

    const answer = event.data.val();
    if (!answer || !Number.isInteger(answer.questionIndex) ||
        !Number.isInteger(answer.choiceIndex)) {
      logger.warn('Rejected malformed race3d answer', { code, uid, answerId });
      return;
    }

    const sessionRef = db.ref(`race3d/sessions/${code}`);
    const sessionSnap = await sessionRef.get();
    const session = sessionSnap.val();
    if (!session || session.status !== 'running') return;

    // The answer key is stored outside the client-readable session tree.
    const keySnap = await db.ref(
      `race3d/privateAnswers/${code}/${answer.questionIndex}`
    ).get();
    const correctIndex = keySnap.val();
    if (!Number.isInteger(correctIndex)) {
      logger.error('Missing private answer key', { code, questionIndex: answer.questionIndex });
      return;
    }

    const playerRef = db.ref(`race3d/scores/${code}/${uid}`);
    let awarded = false;
    let pointAwarded = false;
    let scoreAfter = 0;
    const tx = await playerRef.transaction((current) => {
      awarded = false; pointAwarded = false; // transaction callbacks may run more than once
      current = current || { points: 0, correct: 0, answered: 0, processed: {}, solvedQuestions: {} };
      current.processed = current.processed || {};
      current.solvedQuestions = current.solvedQuestions || {};
      // Idempotency: RTDB may retry a trigger; never award the same event twice.
      if (current.processed[answerId]) {
        scoreAfter = Number(current.points) || 0;
        return current;
      }
      const isCorrect = answer.choiceIndex === correctIndex;
      current.answered = (Number(current.answered) || 0) + 1;
      if (isCorrect && !current.solvedQuestions[String(answer.questionIndex)]) {
        current.points = (Number(current.points) || 0) + 100;
        current.correct = (Number(current.correct) || 0) + 1;
        current.solvedQuestions[String(answer.questionIndex)] = true;
        pointAwarded = true;
      }
      current.processed[answerId] = true;
      scoreAfter = Number(current.points) || 0;
      awarded = true;
      return current;
    });

    if (!tx.committed || !awarded) return;
    scoreAfter = Number(tx.snapshot.val()?.points) || scoreAfter;

    // Public, server-written result event. Clients must not write scores/results.
    await db.ref(`race3d/results/${code}/${answerId}`).set({
      uid,
      questionIndex: answer.questionIndex,
      correct: answer.choiceIndex === correctIndex,
      points: scoreAfter,
      processedAt: admin.database.ServerValue.TIMESTAMP
    });

    const teamId = session.teams && session.teams[uid];
    if (safeKey(teamId)) {
      const teamRef = db.ref(`race3d/teamScores/${code}/${teamId}`);
      await teamRef.transaction((current) => {
        current = current || { points: 0, correct: 0, answered: 0 };
        current.answered = (Number(current.answered) || 0) + 1;
        if (pointAwarded) {
          current.points = (Number(current.points) || 0) + 100;
          current.correct = (Number(current.correct) || 0) + 1;
        }
        current.answered = (Number(current.answered) || 0) + 1;
        return current;
      });
    }
  }
);
