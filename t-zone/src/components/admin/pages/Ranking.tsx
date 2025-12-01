import { useState, useEffect } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { db, getFirebase } from '../../../lib/firebase'
import { toast } from '../../../utils/toast'
import { getApiBase, isBackendAvailable } from '../../../utils/apiConfig'

type RankingUser = {
  id: string
  username: string
  fullName: string
  avatar?: string
  stats: {
    totalPoints: number
    totalDistance: number // km
    totalWorkouts: number
    totalChallenges: number
    streak: number // consecutive days
    achievements: number
  }
  rank?: number
}

type LeaderboardType = 'points' | 'distance' | 'workouts' | 'challenges' | 'streak' | 'achievements'
type TimePeriod = 'all' | 'month' | 'week'

const leaderboardLabels = {
  points: '🏆 Điểm tích lũy',
  distance: '🏃 Quãng đường',
  workouts: '💪 Bài tập',
  challenges: '🎯 Thử thách',
  streak: '🔥 Chuỗi ngày',
  achievements: '🏅 Thành tích'
}

const timePeriodLabels = {
  all: '📊 Tất cả thời gian',
  month: '📅 Tháng này',
  week: '🗓️ Tuần này'
}

export default function Ranking() {
  const [users, setUsers] = useState<RankingUser[]>([])
  const [loading, setLoading] = useState(true)
  const [leaderboard, setLeaderboard] = useState<LeaderboardType>('points')
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('all')
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    loadRankings()
  }, [leaderboard, timePeriod])

  const loadRankings = async () => {
    try {
      setLoading(true)
      const API_BASE = getApiBase()
      const scopeParam: TimePeriod = timePeriod
      let loadedFromApi = false

      if (API_BASE && await isBackendAvailable()) {
        try {
          const { auth } = getFirebase()
          const token = await auth.currentUser?.getIdToken()
          const url = new URL(`${API_BASE}/api/rankings`)
          if (scopeParam === 'week' || scopeParam === 'month') {
            url.searchParams.set('scope', scopeParam)
          } else {
            url.searchParams.set('scope', 'all')
          }

          const resp = await fetch(url.toString(), {
            method: 'GET',
            mode: 'cors',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          })

          if (resp.ok) {
            const payload = await resp.json()
            const rankings = Array.isArray(payload.rankings) ? payload.rankings : []
            const fromApi: RankingUser[] = rankings.map((r: any) => ({
              id: String(r.id),
              username: r.username || '',
              fullName: r.name || r.full_name || r.username || 'Unknown',
              avatar: r.avatar || r.avatar_url,
              stats: {
                totalPoints: Number(r.points ?? r.total_points ?? 0),
                totalDistance: Number(r.totalDistance ?? 0),
                totalWorkouts: Number(r.totalWorkouts ?? 0),
                totalChallenges: Number(r.totalChallenges ?? 0),
                streak: Number(r.streak ?? 0),
                achievements: Number(r.achievements ?? 0),
              },
              rank: Number(r.rank ?? 0) || undefined,
            }))
            setUsers(fromApi)
            loadedFromApi = true
          } else {
            console.warn('[Ranking] API /api/rankings returned status', resp.status)
          }
        } catch (apiErr) {
          console.warn('[Ranking] Failed to load rankings from API, falling back to Firestore:', apiErr)
        }
      }

      if (!loadedFromApi) {
        // Firestore-only fallback
        const snapshot = await getDocs(collection(db, 'users'))
        const data = snapshot.docs.map(doc => {
          const d = doc.data() as any
          const statsSource = (d.stats && typeof d.stats === 'object') ? d.stats : {}

          const toNumber = (value: any, fallback = 0): number => {
            if (typeof value === 'number' && Number.isFinite(value)) return value
            if (typeof value === 'string') {
              const parsed = Number.parseFloat(value)
              if (Number.isFinite(parsed)) return parsed
            }
            return fallback
          }

          return {
            id: doc.id,
            username: d.username || doc.id,
            fullName: d.fullName || d.username || 'Unknown',
            avatar: d.avatar,
            stats: {
              totalPoints: toNumber(d.totalPoints ?? statsSource.totalPoints, 0),
              totalDistance: toNumber(d.totalDistance ?? statsSource.totalDistance, 0),
              totalWorkouts: toNumber(d.totalWorkouts ?? statsSource.totalWorkouts, 0),
              totalChallenges: toNumber(d.totalChallenges ?? statsSource.totalChallenges, 0),
              streak: toNumber(d.streak ?? statsSource.streak, 0),
              achievements: toNumber(d.achievements ?? statsSource.achievements ?? (Array.isArray(d.badges) ? d.badges.length : 0), 0)
            }
          } as RankingUser
        })

        const sorted = data.sort((a, b) => {
          switch (leaderboard) {
            case 'points': return b.stats.totalPoints - a.stats.totalPoints
            case 'distance': return b.stats.totalDistance - a.stats.totalDistance
            case 'workouts': return b.stats.totalWorkouts - a.stats.totalWorkouts
            case 'challenges': return b.stats.totalChallenges - a.stats.totalChallenges
            case 'streak': return b.stats.streak - a.stats.streak
            case 'achievements': return b.stats.achievements - a.stats.achievements
            default: return 0
          }
        }).map((u, i) => ({ ...u, rank: i + 1 }))

        setUsers(sorted)
      }
    } catch (error) {
      console.error('Error loading rankings:', error)
      toast.error('Không thể tải bảng xếp hạng')
    } finally {
      setLoading(false)
    }
  }

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.fullName.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getRankBadge = (rank: number) => {
    if (rank === 1) return <span className="text-4xl">🥇</span>
    if (rank === 2) return <span className="text-4xl">🥈</span>
    if (rank === 3) return <span className="text-4xl">🥉</span>
    return <span className="text-2xl font-bold text-white/40">#{rank}</span>
  }

  const getRankColor = (rank: number) => {
    if (rank === 1) return 'from-yellow-500/30 to-yellow-600/30 border-yellow-500/50'
    if (rank === 2) return 'from-gray-400/30 to-gray-500/30 border-gray-400/50'
    if (rank === 3) return 'from-orange-700/30 to-orange-800/30 border-orange-700/50'
    return 'from-white/5 to-white/10 border-white/10'
  }

  const getStatValue = (user: RankingUser) => {
    switch (leaderboard) {
      case 'points': return `${user.stats.totalPoints.toLocaleString()} điểm`
      case 'distance': return `${user.stats.totalDistance.toFixed(1)} km`
      case 'workouts': return `${user.stats.totalWorkouts} bài`
      case 'challenges': return `${user.stats.totalChallenges} thử thách`
      case 'streak': return `${user.stats.streak} ngày`
      case 'achievements': return `${user.stats.achievements} thành tích`
      default: return '0'
    }
  }

  const topThree = filteredUsers.slice(0, 3)
  const otherUsers = filteredUsers.slice(3)

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          🏆 Bảng xếp hạng
        </h1>
        <p className="text-white/60 mt-1">
          Xếp hạng người dùng theo thành tích
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <input
          type="text"
          placeholder="🔍 Tìm kiếm người dùng..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50"
        />
        <select
          value={leaderboard}
          onChange={(e) => setLeaderboard(e.target.value as LeaderboardType)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50"
        >
          {Object.entries(leaderboardLabels).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <select
          value={timePeriod}
          onChange={(e) => setTimePeriod(e.target.value as TimePeriod)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-orange-500/50"
        >
          {Object.entries(timePeriodLabels).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="text-center py-20">
          <div className="inline-block w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="text-center py-20 bg-white/5 rounded-2xl border border-white/10">
          <p className="text-4xl mb-4">🔍</p>
          <p className="text-white/60">Không tìm thấy người dùng nào</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top 3 Podium */}
          {topThree.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* 2nd Place */}
              {topThree[1] && (
                <div className={`bg-gradient-to-br ${getRankColor(2)} backdrop-blur-sm rounded-2xl border p-6 order-1 md:order-1`}>
                  <div className="text-center space-y-3">
                    <div className="flex justify-center">{getRankBadge(2)}</div>
                    <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-gray-400 to-gray-600 flex items-center justify-center text-3xl border-4 border-gray-400/50">
                      {topThree[1].avatar ? <img src={topThree[1].avatar} alt="" className="w-full h-full rounded-full" /> : '👤'}
                    </div>
                    <div>
                      <h3 className="font-bold text-white">{topThree[1].fullName}</h3>
                      <p className="text-white/60 text-sm">@{topThree[1].username}</p>
                    </div>
                    <div className="bg-white/10 rounded-lg p-3">
                      <div className="text-2xl font-bold text-white">{getStatValue(topThree[1])}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* 1st Place */}
              {topThree[0] && (
                <div className={`bg-gradient-to-br ${getRankColor(1)} backdrop-blur-sm rounded-2xl border p-6 order-2 md:order-2 transform md:scale-110 md:-translate-y-4 z-10`}>
                  <div className="text-center space-y-3">
                    <div className="flex justify-center">{getRankBadge(1)}</div>
                    <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 flex items-center justify-center text-4xl border-4 border-yellow-400/50 shadow-lg shadow-yellow-500/50">
                      {topThree[0].avatar ? <img src={topThree[0].avatar} alt="" className="w-full h-full rounded-full" /> : '👤'}
                    </div>
                    <div>
                      <div className="inline-block px-3 py-1 bg-yellow-500/20 rounded-full text-yellow-300 text-xs font-semibold mb-1">
                        👑 Hạng 1
                      </div>
                      <h3 className="font-bold text-xl text-white">{topThree[0].fullName}</h3>
                      <p className="text-white/60 text-sm">@{topThree[0].username}</p>
                    </div>
                    <div className="bg-white/10 rounded-lg p-3 border border-yellow-500/30">
                      <div className="text-3xl font-bold text-yellow-300">{getStatValue(topThree[0])}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* 3rd Place */}
              {topThree[2] && (
                <div className={`bg-gradient-to-br ${getRankColor(3)} backdrop-blur-sm rounded-2xl border p-6 order-3 md:order-3`}>
                  <div className="text-center space-y-3">
                    <div className="flex justify-center">{getRankBadge(3)}</div>
                    <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-orange-700 to-orange-900 flex items-center justify-center text-3xl border-4 border-orange-700/50">
                      {topThree[2].avatar ? <img src={topThree[2].avatar} alt="" className="w-full h-full rounded-full" /> : '👤'}
                    </div>
                    <div>
                      <h3 className="font-bold text-white">{topThree[2].fullName}</h3>
                      <p className="text-white/60 text-sm">@{topThree[2].username}</p>
                    </div>
                    <div className="bg-white/10 rounded-lg p-3">
                      <div className="text-2xl font-bold text-white">{getStatValue(topThree[2])}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Remaining Rankings */}
          {otherUsers.length > 0 && (
            <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm rounded-2xl border border-white/10 overflow-hidden">
              <div className="p-4 border-b border-white/10 bg-white/5">
                <h3 className="font-semibold text-white">📋 Bảng xếp hạng chi tiết</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white/5">
                    <tr className="text-left text-white/60 text-sm">
                      <th className="px-4 py-3 w-16">Hạng</th>
                      <th className="px-4 py-3">Người dùng</th>
                      <th className="px-4 py-3 text-right">{leaderboardLabels[leaderboard]}</th>
                      <th className="px-4 py-3 text-center">Thành tích</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {otherUsers.map(user => (
                      <tr key={user.id} className="hover:bg-white/5 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center">
                            {getRankBadge(user.rank!)}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-blue-800 flex items-center justify-center text-white font-semibold shrink-0">
                              {user.avatar ? <img src={user.avatar} alt="" className="w-full h-full rounded-full" /> : user.fullName[0]}
                            </div>
                            <div>
                              <div className="font-medium text-white">{user.fullName}</div>
                              <div className="text-sm text-white/50">@{user.username}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="text-lg font-bold text-orange-400">{getStatValue(user)}</div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-3 text-sm">
                            <span className="text-white/60">🏅 {user.stats.achievements}</span>
                            <span className="text-white/60">🔥 {user.stats.streak}d</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        {[
          { label: 'Tổng người dùng', value: users.length, icon: '👥' },
          { label: 'Điểm TB', value: Math.floor(users.reduce((sum, u) => sum + u.stats.totalPoints, 0) / users.length || 0), icon: '🏆' },
          { label: 'Quãng đường TB', value: `${(users.reduce((sum, u) => sum + u.stats.totalDistance, 0) / users.length || 0).toFixed(1)}km`, icon: '🏃' },
          { label: 'Bài tập TB', value: Math.floor(users.reduce((sum, u) => sum + u.stats.totalWorkouts, 0) / users.length || 0), icon: '💪' },
          { label: 'Chuỗi dài nhất', value: `${Math.max(...users.map(u => u.stats.streak), 0)}d`, icon: '🔥' },
          { label: 'Thành tích TB', value: Math.floor(users.reduce((sum, u) => sum + u.stats.achievements, 0) / users.length || 0), icon: '🏅' },
        ].map((stat, i) => (
          <div key={i} className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/60 text-xs">{stat.label}</p>
                <p className="text-xl font-bold text-white mt-1">{stat.value}</p>
              </div>
              <span className="text-3xl opacity-50">{stat.icon}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

