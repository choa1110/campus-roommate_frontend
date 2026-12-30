// Browser sessions do not persist chat history.
export function initDB() {}
export function saveMessage(_owner: number, _message: unknown) {}
export function saveMessagesBatch(_owner: number, _messages: unknown[]) {}
export function getMessagesFromDB(_owner: number, _room: number): any[] { return [] }

export function clearAccountMessages(_ownerId: number) {}
