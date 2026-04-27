// src/database/db.ts
import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';

const isWeb = Platform.OS === 'web';
const db = isWeb ? null : SQLite.openDatabaseSync('chat.db');

export const initDB = () => {
  if (isWeb) {
    console.log("[웹 환경] SQLite 로컬 DB를 사용하지 않습니다.");
    return;
  }

  try {
    db!.execSync(`
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY NOT NULL,
        roomId INTEGER NOT NULL,
        senderId INTEGER NOT NULL,
        message TEXT NOT NULL,
        isRead INTEGER NOT NULL, -- SQLite는 boolean 대신 0과 1 사용
        createdDate TEXT
      );
    `);
    console.log("로컬 DB 세팅 완료!");
  } catch (error) {
    console.error("로컬 DB 세팅 실패:", error);
  }
};

export const saveMessage = (msg: any) => {
  if (isWeb || !db) return;
  try {
    db.runSync(
      `INSERT OR REPLACE INTO messages (id, roomId, senderId, message, isRead, createdDate) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        msg.id, 
        msg.roomId, 
        msg.senderId, 
        msg.message, 
        msg.isRead ? 1 : 0,
        msg.createdDate || new Date().toISOString()
      ]
    );
  } catch (error) {
    console.error("[DB] 메시지 저장 실패:", error);
  }
};

export const saveMessagesBatch = (messages: any[]) => {
  if (isWeb || !db) return;
  try {
    db.withTransactionSync(() => {
      for (const msg of messages) {
        db.runSync(
          `INSERT OR IGNORE INTO messages (id, roomId, senderId, message, isRead, createdDate) 
           VALUES (?, ?, ?, ?, ?, ?)`,
          [msg.id, msg.roomId, msg.senderId, msg.message, msg.isRead ? 1 : 0, msg.createdDate || new Date().toISOString()]
        );
      }
    });
  } catch (error) {
    console.error("[DB] 메시지 일괄 저장 실패:", error);
  }
};

export const getMessagesFromDB = (roomId: number) => {
  if (isWeb || !db) return [];
  try {
    const result = db.getAllSync(
      `SELECT * FROM messages WHERE roomId = ? ORDER BY id DESC LIMIT 50`,
      [roomId]
    );
    
    return result.map((row: any) => ({
      ...row,
      isRead: row.isRead === 1
    }));
  } catch (error) {
    console.error("[DB] 메시지 조회 실패:", error);
    return [];
  }
};

export default db;