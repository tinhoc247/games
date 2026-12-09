'use strict';

// Firebase Cloud Functions v2. This module is intentionally separate from
// the existing race/ game. It listens only to race3d answer events.
const { onValueCreated } = require('firebase-functions/v2/database');
const logger = require('firebase-functions/logger');
const admin = require('firebase-admin');

if (!admin.apps.length) admin.initializeApp();
const db = admin.database();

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
    let scoreAfter = 0;
    const tx = await playerRef.transaction((current) => {
      awarded = false; // transaction callbacks may run more than once
      current = current || { points: 0, correct: 0, answered: 0, processed: {} };
      current.processed = current.processed || {};
      // Idempotency: RTDB may retry a trigger; never award the same event twice.
      if (current.processed[answerId]) {
        scoreAfter = Number(current.points) || 0;
        return current;
      }
      const isCorrect = answer.choiceIndex === correctIndex;
      current.answered = (Number(current.answered) || 0) + 1;
      if (isCorrect) {
        current.points = (Number(current.points) || 0) + 100;
        current.correct = (Number(current.correct) || 0) + 1;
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
        if (answer.choiceIndex === correctIndex) {
          current.points = (Number(current.points) || 0) + 100;
          current.correct = (Number(current.correct) || 0) + 1;
        }
        return current;
      });
    }
  }
);
