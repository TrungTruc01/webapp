/**
 * Presence Service - Quản lý trạng thái online/offline của users
 * Cung cấp các hàm helper để admin có thể query và quản lý user presence
 */

import { getFirebase } from '../lib/firebase'
import { collection, query, where, getDocs, Timestamp, onSnapshot } from 'firebase/firestore'

export interface OnlineUser {
  uid: string
  username: string
  fullName?: string | null
  email?: string | null
  role?: string
  status: 'online' | 'offline' | 'away'
  connectedAt?: Timestamp
  lastSeen?: Timestamp
  updatedAt?: Timestamp
  userAgent?: string
}

/**
 * Kiểm tra user có online không dựa trên lastSeen
 * User được coi là offline nếu lastSeen > 5 phút (300 giây)
 */
export function isUserOnline(user: OnlineUser): boolean {
  if (user.status === 'offline') return false
  if (user.status === 'online') return true
  
  // Nếu không có lastSeen, coi là offline
  if (!user.lastSeen) return false
  
  // Kiểm tra lastSeen có trong vòng 5 phút không
  const lastSeenSeconds = user.lastSeen.toMillis() / 1000
  const nowSeconds = Date.now() / 1000
  const timeDiff = nowSeconds - lastSeenSeconds
  
  // Nếu quá 5 phút (300 giây), coi là offline
  return timeDiff < 300
}

/**
 * Lấy danh sách tất cả users trong online_users collection
 */
export async function getAllPresenceUsers(): Promise<OnlineUser[]> {
  const { db } = getFirebase()
  const presenceRef = collection(db, 'online_users')
  const snapshot = await getDocs(presenceRef)
  
  return snapshot.docs.map(doc => ({
    ...doc.data(),
    uid: doc.data().uid
  })) as OnlineUser[]
}

/**
 * Lấy danh sách users đang online (status = 'online' và lastSeen < 5 phút)
 */
export async function getOnlineUsers(): Promise<OnlineUser[]> {
  const allUsers = await getAllPresenceUsers()
  return allUsers.filter(user => isUserOnline(user))
}

/**
 * Lấy danh sách users đang offline (status = 'offline' hoặc lastSeen > 5 phút)
 */
export async function getOfflineUsers(): Promise<OnlineUser[]> {
  const allUsers = await getAllPresenceUsers()
  return allUsers.filter(user => !isUserOnline(user))
}

/**
 * Đếm số lượng users đang online
 */
export async function getOnlineUserCount(): Promise<number> {
  const onlineUsers = await getOnlineUsers()
  return onlineUsers.length
}

/**
 * Subscribe real-time để lắng nghe thay đổi trong online_users collection
 * @param callback - Function được gọi khi có thay đổi
 * @returns Function để unsubscribe
 */
export function subscribeToPresence(
  callback: (onlineUsers: OnlineUser[], offlineUsers: OnlineUser[]) => void
): () => void {
  const { db } = getFirebase()
  const presenceRef = collection(db, 'online_users')
  
  const unsubscribe = onSnapshot(
    presenceRef,
    (snapshot) => {
      const allUsers = snapshot.docs.map(doc => ({
        ...doc.data(),
        uid: doc.data().uid
      })) as OnlineUser[]
      
      const onlineUsers = allUsers.filter(user => isUserOnline(user))
      const offlineUsers = allUsers.filter(user => !isUserOnline(user))
      
      callback(onlineUsers, offlineUsers)
    },
    (error) => {
      console.error('Error subscribing to presence:', error)
      callback([], [])
    }
  )
  
  return unsubscribe
}

/**
 * Lấy thông tin presence của một user cụ thể
 */
export async function getUserPresence(username: string): Promise<OnlineUser | null> {
  const { db } = getFirebase()
  const presenceRef = collection(db, 'online_users')
  const q = query(presenceRef, where('username', '==', username))
  const snapshot = await getDocs(q)
  
  if (snapshot.empty) return null
  
  const doc = snapshot.docs[0]
  return {
    ...doc.data(),
    uid: doc.data().uid
  } as OnlineUser
}

