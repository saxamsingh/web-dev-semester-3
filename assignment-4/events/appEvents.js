const EventEmitter = require('events');

class AppEventEmitter extends EventEmitter {}

const appEvents = new AppEventEmitter();

appEvents.on('user:registered', ({ id, username, email, role }) => {
  console.log(`[event] user:registered -> ${username} (${email}, role=${role}, id=${id})`);
});

appEvents.on('user:loggedIn', ({ id, username, role }) => {
  console.log(`[event] user:loggedIn -> ${username} (role=${role}, id=${id})`);
});

appEvents.on('note:created', ({ noteId, owner, title }) => {
  console.log(`[event] note:created -> "${title}" (id=${noteId}, owner=${owner})`);
});

appEvents.on('note:updated', ({ noteId, owner }) => {
  console.log(`[event] note:updated -> id=${noteId} by ${owner}`);
});

appEvents.on('note:deleted', ({ noteId, owner }) => {
  console.log(`[event] note:deleted -> id=${noteId} by ${owner}`);
});

appEvents.on('chat:message', ({ room, username, message }) => {
  console.log(`[${room}] ${username}: ${message}`);
});

module.exports = appEvents;
