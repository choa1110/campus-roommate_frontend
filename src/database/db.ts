import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';

const isWeb = Platform.OS === 'web';
const db = isWeb ? null : SQLite.openDatabaseSync('chat.db');

export const initDB = () => {
  if (isWeb) {

    return;
  }

  try {
    db!.execSync(`
      CREATE TABLE IF NOT EXISTS account_messages (
        ownerId INTEGER NOT NULL,
        id INTEGER NOT NULL,
        roomId INTEGER NOT NULL,
        senderId INTEGER NOT NULL,
        message TEXT NOT NULL,
        isRead INTEGER NOT NULL, -- SQLite는 boolean 대신 0과 1 사용
        createdDate TEXT,
        PRIMARY KEY (ownerId, id)
      );
    `);

  } catch (error) {
    console.warn("로컬 DB 세팅 실패:")
  }
};

export const saveMessage = (ownerId: number, msg: any) => {
  if (isWeb || !db) return;
  try {
    db.runSync(
      `INSERT OR REPLACE INTO account_messages (ownerId, id, roomId, senderId, message, isRead, createdDate)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        ownerId, msg.id,
        msg.roomId,
        msg.senderId,
        msg.message,
        msg.isRead ? 1 : 0,
        msg.createdDate || new Date().toISOString()
      ]
    );
  } catch (error) {
    console.warn("[DB] 메시지 저장 실패:")
  }
};

export const saveMessagesBatch = (ownerId: number, messages: any[]) => {
  if (isWeb || !db) return;
  try {
    db.withTransactionSync(() => {
      for (const msg of messages) {
        db.runSync(
          `INSERT OR REPLACE INTO account_messages (ownerId, id, roomId, senderId, message, isRead, createdDate)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [ownerId, msg.id, msg.roomId, msg.senderId, msg.message, msg.isRead ? 1 : 0, msg.createdDate || new Date().toISOString()]
        );
      }
    });
  } catch (error) {
    console.warn("[DB] 메시지 일괄 저장 실패:")
  }
};

export const getMessagesFromDB = (ownerId: number, roomId: number) => {
  if (isWeb || !db) return [];
  try {
    const result = db.getAllSync(
      `SELECT * FROM account_messages WHERE ownerId = ? AND roomId = ? ORDER BY id DESC LIMIT 20`,
      [ownerId, roomId]
    );

    return result.reverse().map((row: any) => ({
      ...row,
      isRead: row.isRead === 1
    }));
  } catch (error) {
    console.warn("[DB] 메시지 조회 실패:")
    return [];
  }
};

export default db;
export function clearAccountMessages(ownerId: number) {
  db?.runSync('DELETE FROM account_messages WHERE ownerId = ?', [ownerId])
}
