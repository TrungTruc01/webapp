import { Box, Button, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, LinearProgress, Paper, Stack, Tooltip, Typography, List, ListItem, ListItemIcon, ListItemText } from '@mui/material'
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import FilterListIcon from '@mui/icons-material/FilterList'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import LightbulbIcon from '@mui/icons-material/Lightbulb'
import { useNavigate } from 'react-router-dom'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { collection, doc, onSnapshot, query, where, getDocs } from 'firebase/firestore'
import { getFirebase } from '../../lib/firebase'
import { achievementService, ACHIEVEMENT_GUIDES, type AchievementKey } from '../../services/achievementService'

type AchievementProgress = { current: number; goal: number; completed: boolean }

type UserAchievementsDoc = {
  userId: string
  achievements: Partial<Record<AchievementKey, AchievementProgress>>
  lastUpdated?: any
}

type UiCard = {
  id: AchievementKey
  title: string
  group: 'consistency' | 'energy' | 'challenge'
  icon: string
  progress: AchievementProgress
}

const DEFAULT_CARDS_META: Omit<UiCard, 'progress'>[] = [
  { id: '7days', title: '7 ngày liên tiếp', group: 'consistency', icon: '🏅' },
  { id: '30days', title: '30 ngày liên tiếp', group: 'consistency', icon: '🥇' },
  { id: '50sessions', title: '50 buổi tập', group: 'consistency', icon: '🏆' },
  { id: '3000kcal', title: '3000 kcal đốt cháy', group: 'energy', icon: '⚡' },
  { id: '5000kcal', title: '5000 kcal đốt cháy', group: 'energy', icon: '🔥' },
  { id: '100km', title: '100 km chạy', group: 'energy', icon: '👟' },
  { id: '200km', title: '200 km chạy', group: 'energy', icon: '🚀' },
  { id: '10challenges', title: 'Hoàn thành 10 thử thách', group: 'challenge', icon: '🎯' },
  { id: '5community', title: 'Tham gia 5 hoạt động cộng đồng', group: 'challenge', icon: '🤝' },
]

export function Achievements() {
  const navigate = useNavigate()
  const { auth, db } = getFirebase()
  const [ua, setUa] = useState<UserAchievementsDoc | null>(null)
  const [templates, setTemplates] = useState<Array<{ docId: string; title?: string; icon?: string }>>([])
  const [filter, setFilter] = useState<'all' | UiCard['group']>('all')
  const [unlockedPopup, setUnlockedPopup] = useState<UiCard | null>(null)
  const [showGuide, setShowGuide] = useState(false)
  const [selectedGuide, setSelectedGuide] = useState<AchievementKey | null>(null)
  const prevCompletedRef = useRef<Set<string>>(new Set())

  // Scroll to top
  useEffect(() => { window.scrollTo(0, 0) }, [])

  // Subscribe to Firestore:
  // 1) Prefer user_achievements/<uid> (map structure)
  // 2) Fallback to user_achievements collection filtered by userId
  // 3) Fallback to achievements collection (ach-001, ach-002, etc.) - read all and map
  //    This also runs when user is anonymous → still show template achievements
  useEffect(() => {
    const uid = auth.currentUser && !auth.currentUser.isAnonymous ? auth.currentUser.uid : ''

    // Always subscribe templates for titles/icons from admin collection
    const achievementsCol = collection(db, 'achievements')
    const stopTemplates = onSnapshot(achievementsCol, (snap) => {
      const arr: Array<{ docId: string; title?: string; icon?: string }> = []
      snap.forEach((d) => {
        const data = d.data() as any
        arr.push({ docId: d.id, title: data?.title, icon: data?.icon })
      })
      setTemplates(arr)
    })

    // If no signed-in user, directly show templates
    if (!uid) {
      const stop = onSnapshot(achievementsCol, (snap) => {
        const map: Partial<Record<AchievementKey, AchievementProgress>> = {}
        snap.forEach((d) => {
          const key = mapLegacyIdToKey(d.id) || mapTitleToKey((d.data() as any)?.title)
          if (!key) return
          const val = d.data() as any
          const current = Number(val.current ?? val.progress ?? 0)
          const goal = Number(val.goal ?? val.targetValue ?? inferGoalFromId(key))
          const completed = Boolean(val.completed ?? val.isUnlocked ?? (goal > 0 && current >= goal))
          map[key] = { current, goal, completed }
        })
        setUa({ userId: 'anonymous', achievements: map })
      })
      return () => { try { stop() } catch {} ; try { stopTemplates() } catch {} }
    }

    // Auto-update achievements from user data
    const updateAchievements = async () => {
      try {
        await achievementService.updateUserAchievements(uid)
      } catch (error) {
        console.error('Error updating achievements:', error)
      }
    }

    // Update achievements when component mounts and periodically
    updateAchievements()
    const updateInterval = setInterval(updateAchievements, 60000) // Update every minute

    // Listen to activity changes to update achievements in real-time
    const activityLogsRef = collection(db, 'activity_logs')
    const runningSessionsRef = collection(db, 'running_sessions')
    const meditationSessionsRef = collection(db, 'meditation_sessions')
    const workoutSessionsRef = collection(db, 'workout_sessions')

    const activityQuery = query(activityLogsRef, where('userId', '==', uid))
    const runningQuery = query(runningSessionsRef, where('userId', '==', uid))
    const meditationQuery = query(meditationSessionsRef, where('userId', '==', uid))
    const workoutQuery = query(workoutSessionsRef, where('userId', '==', uid))

    const stopActivity = onSnapshot(activityQuery, () => updateAchievements(), (err) => console.error('Activity logs listener error:', err))
    const stopRunning = onSnapshot(runningQuery, () => updateAchievements(), (err) => console.error('Running sessions listener error:', err))
    const stopMeditation = onSnapshot(meditationQuery, () => updateAchievements(), (err) => console.error('Meditation sessions listener error:', err))
    const stopWorkout = onSnapshot(workoutQuery, () => updateAchievements(), (err) => console.error('Workout sessions listener error:', err))

    const primaryRef = doc(db, 'user_achievements', uid)
    let fallbackStop: undefined | (() => void)
    const primaryStop = onSnapshot(primaryRef, async (snap) => {
      const data = snap.data() as UserAchievementsDoc | undefined
      if (data && data.achievements && Object.keys(data.achievements).length > 0) {
        setUa(data)
        // If primary has data, ensure fallback (if any) is unsubscribed
        if (fallbackStop) { try { fallbackStop() } catch {} ; fallbackStop = undefined }
      } else {
        // Try user_achievements collection filtered by userId
        if (!fallbackStop) {
          const userAchievementsCol = collection(db, 'user_achievements')
          const userAchievementsQuery = query(userAchievementsCol, where('userId', '==', uid))
          fallbackStop = onSnapshot(userAchievementsQuery, async (qs) => {
            if (!qs.empty) {
              // Transform collection format to map format
              const map: Partial<Record<AchievementKey, AchievementProgress>> = {}
              qs.forEach((d) => {
                const docData = d.data() as any
                const achievementId = docData.achievementId || d.id
                const key = mapLegacyIdToKey(achievementId)
                if (!key) return
                const current = Number(docData.progress ?? docData.current ?? 0)
                const goal = Number(docData.goal ?? inferGoalFromId(key))
                const completed = Boolean(docData.isUnlocked ?? docData.completed ?? (goal > 0 && current >= goal))
                map[key] = { current, goal, completed }
              })
              setUa({ userId: uid, achievements: map })
              return
            }
            
            // Last fallback: query achievements collection directly (ach-001, ach-002, etc.)
            try {
              const achievementsCol = collection(db, 'achievements')
              const achievementsSnapshot = await getDocs(achievementsCol)
              const map: Partial<Record<AchievementKey, AchievementProgress>> = {}
              achievementsSnapshot.forEach((d) => {
                const key = mapLegacyIdToKey(d.id) || mapTitleToKey((d.data() as any)?.title)
                if (!key) return
                const val = d.data() as any
                // Check if this doc has user-specific progress fields
                const userId = val.userId || val.user_id
                if (userId && userId !== uid) return // Skip if belongs to different user
                
                const current = Number(val.current ?? val.progress ?? 0)
                const goal = Number(val.goal ?? val.targetValue ?? inferGoalFromId(key))
                const completed = Boolean(val.completed ?? val.isUnlocked ?? (goal > 0 && current >= goal))
                map[key] = { current, goal, completed }
              })
              setUa({ userId: uid, achievements: map })
            } catch (err) {
              console.error('Error loading achievements:', err)
              setUa({ userId: uid, achievements: {} })
            }
          }, (err) => {
            console.error('Error in user_achievements query:', err)
            // Try direct achievements collection as last resort
            const achievementsCol = collection(db, 'achievements')
            getDocs(achievementsCol).then((snap) => {
              const map: Partial<Record<AchievementKey, AchievementProgress>> = {}
              snap.forEach((d) => {
                const key = mapLegacyIdToKey(d.id) || mapTitleToKey((d.data() as any)?.title)
                if (!key) return
                const val = d.data() as any
                const userId = val.userId || val.user_id
                if (userId && userId !== uid) return
                const current = Number(val.current ?? val.progress ?? 0)
                const goal = Number(val.goal ?? val.targetValue ?? inferGoalFromId(key))
                const completed = Boolean(val.completed ?? val.isUnlocked ?? (goal > 0 && current >= goal))
                map[key] = { current, goal, completed }
              })
              setUa({ userId: uid, achievements: map })
            }).catch(() => {
              setUa({ userId: uid, achievements: {} })
            })
          })
        }
      }
    })

    return () => {
      clearInterval(updateInterval)
      try { primaryStop() } catch {}
      try { fallbackStop && fallbackStop() } catch {}
      try { stopTemplates() } catch {}
      try { stopActivity() } catch {}
      try { stopRunning() } catch {}
      try { stopMeditation() } catch {}
      try { stopWorkout() } catch {}
    }
  }, [auth, db])

  const cards: UiCard[] = useMemo(() => {
    const progress = ua?.achievements || {}
    // Merge templates into meta when possible
    const metaFromTemplates: Omit<UiCard, 'progress'>[] = []
    const seen = new Set<AchievementKey>()
    for (const t of templates) {
      const key = mapLegacyIdToKey(t.docId) || mapTitleToKey(t.title)
      if (!key || seen.has(key)) continue
      seen.add(key)
      metaFromTemplates.push({
        id: key,
        title: t.title || getDefaultTitle(key),
        group: getGroupFromKey(key),
        icon: t.icon || getDefaultIcon(key),
      })
    }
    const base = metaFromTemplates.length ? metaFromTemplates : DEFAULT_CARDS_META
    return base.map((m) => ({
      ...m,
      progress: progress[m.id] || { current: 0, goal: inferGoalFromId(m.id), completed: false },
    }))
  }, [ua, templates])

  // Detect newly completed items → show popup + confetti
  useEffect(() => {
    const nowCompleted = new Set(cards.filter(c => c.progress.completed).map(c => c.id))
    const prevCompleted = prevCompletedRef.current
    for (const id of nowCompleted) {
      if (!prevCompleted.has(id)) {
        const c = cards.find(x => x.id === id) || null
        if (c) {
          setUnlockedPopup(c)
          triggerSoftConfetti()
          break
        }
      }
    }
    prevCompletedRef.current = nowCompleted
  }, [cards])

  const completedCount = cards.filter(c => c.progress.completed).length
  const percentOverall = useMemo(() => {
    if (cards.length === 0) return 0
    const ratios = cards.map(c => Math.min(1, c.progress.goal ? c.progress.current / c.progress.goal : 0))
    return Math.round((ratios.reduce((a, b) => a + b, 0) / cards.length) * 100)
  }, [cards])

  const filtered = filter === 'all' ? cards : cards.filter(c => c.group === filter)

  return (
    <Container maxWidth={false} sx={{ px: 0, py: 2, pb: 10 }}>
      {/* Header */}
      <Paper
        elevation={0}
        sx={{
          mb: 2,
          borderRadius: 2,
          p: 2,
          overflow: 'hidden',
          position: 'relative',
          bgcolor: 'rgba(10,10,10,0.7)',
          border: '1px solid rgba(0,255,200,0.1)',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 10px 30px rgba(0,255,200,0.08)'
        }}
      >
        <Box sx={{ position: 'absolute', inset: 0, background: 'radial-gradient(1200px 200px at -10% -20%, rgba(0,230,118,0.12), transparent 60%), radial-gradient(1000px 200px at 110% -30%, rgba(0,255,200,0.10), transparent 60%)', pointerEvents: 'none' }} />
        <Stack direction="row" alignItems="center" spacing={1} sx={{ position: 'relative' }}>
        <IconButton color="inherit" onClick={() => navigate('/profile')}>
          <ArrowBackIosNewIcon fontSize="small" />
        </IconButton>
          <Typography variant="h6" fontWeight={800} sx={{ letterSpacing: 0.3 }}>Thành tích🏅</Typography>
          <Chip size="small" label={`${completedCount}/${cards.length}`} sx={{ ml: 1, bgcolor: 'rgba(0,255,200,0.08)', color: '#00ffc8', border: '1px solid rgba(0,255,200,0.35)' }} />
          <Box sx={{ flex: 1 }} />
          <Chip icon={<FilterListIcon />} label={filterLabel(filter)} onClick={() => cycleFilter(setFilter, filter)} variant="outlined" sx={{ color: '#00e676', borderColor: 'rgba(0,230,118,0.5)', '& .MuiChip-icon': { color: '#00e676' } }} />
      </Stack>
        <Box sx={{ mt: 1.5 }}>
          <LinearProgress variant="determinate" value={percentOverall} sx={{ height: 8, borderRadius: 999, bgcolor: 'rgba(255,255,255,0.06)', '& .MuiLinearProgress-bar': { background: 'linear-gradient(90deg, #00e676, #00ffc8)' } }} />
          <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.75 }}>
            <Typography variant="caption" color="text.secondary">Tiến độ tổng thể</Typography>
            <Typography variant="caption" sx={{ color: '#00ffc8', fontWeight: 700 }}>{percentOverall}%</Typography>
                </Stack>
        </Box>
      </Paper>

      {/* Groups */}
      <Section title="Liên tục & Kiên trì">
        <CardsGrid 
          items={filtered.filter(c => c.group === 'consistency' || filter !== 'all')} 
          filter={filter}
          onSelectGuide={(id) => { setSelectedGuide(id); setShowGuide(true) }}
        />
      </Section>
      <Section title="Năng lượng & Vận động">
        <CardsGrid 
          items={filtered.filter(c => c.group === 'energy' || filter !== 'all')} 
          filter={filter}
          onSelectGuide={(id) => { setSelectedGuide(id); setShowGuide(true) }}
        />
      </Section>
      <Section title="Thử thách & Kết quả">
        <CardsGrid 
          items={filtered.filter(c => c.group === 'challenge' || filter !== 'all')} 
          filter={filter}
          onSelectGuide={(id) => { setSelectedGuide(id); setShowGuide(true) }}
        />
      </Section>

      {/* Unlocked popup */}
      <Dialog open={!!unlockedPopup} onClose={() => setUnlockedPopup(null)} PaperProps={{ sx: { borderRadius: 2, bgcolor: '#0b0b0b', border: '1px solid rgba(0,255,200,0.2)' } }}>
        {unlockedPopup && (
          <Fragment>
            <DialogTitle sx={{ color: '#00ffc8' }}>🎉 Chúc mừng!</DialogTitle>
            <DialogContent>
              <Typography sx={{ mb: 1.5 }}>Bạn vừa đạt thành tích:</Typography>
              <Typography variant="h6" sx={{ color: '#00e676', fontWeight: 800 }}>{unlockedPopup.icon} {unlockedPopup.title}</Typography>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setUnlockedPopup(null)} variant="contained" sx={{ bgcolor: '#00e676', color: '#000', fontWeight: 800, '&:hover': { bgcolor: '#00ffa0' } }}>OK</Button>
            </DialogActions>
          </Fragment>
        )}
      </Dialog>

      {/* Guide Detail Dialog */}
      <Dialog 
        open={showGuide && selectedGuide !== null} 
        onClose={() => { setShowGuide(false); setSelectedGuide(null) }}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2, bgcolor: '#0b0b0b', border: '1px solid rgba(0,255,200,0.2)' } }}
      >
        {selectedGuide && (
          <Fragment>
            <DialogTitle sx={{ color: '#00ffc8', display: 'flex', alignItems: 'center', gap: 1 }}>
              <span style={{ fontSize: '2rem' }}>
                {DEFAULT_CARDS_META.find(c => c.id === selectedGuide)?.icon || 
                 cards.find(c => c.id === selectedGuide)?.icon || 
                 '🏆'}
              </span>
              <Box>
                <Typography variant="h6">{ACHIEVEMENT_GUIDES[selectedGuide].title}</Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  {ACHIEVEMENT_GUIDES[selectedGuide].description}
                </Typography>
              </Box>
            </DialogTitle>
            <DialogContent>
              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" sx={{ color: '#00e676', mb: 1.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CheckCircleIcon fontSize="small" />
                  Cách hoàn thành:
                </Typography>
                <List dense>
                  {ACHIEVEMENT_GUIDES[selectedGuide].howToComplete.map((step, idx) => (
                    <ListItem key={idx} sx={{ py: 0.5 }}>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        <Typography sx={{ color: '#00ffc8', fontWeight: 700 }}>{idx + 1}.</Typography>
                      </ListItemIcon>
                      <ListItemText 
                        primary={step}
                        primaryTypographyProps={{ sx: { color: 'rgba(255,255,255,0.9)', fontSize: '0.9rem' } }}
                      />
                    </ListItem>
                  ))}
                </List>
              </Box>
              <Box>
                <Typography variant="subtitle2" sx={{ color: '#00e676', mb: 1.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <LightbulbIcon fontSize="small" />
                  Mẹo hữu ích:
                </Typography>
                <List dense>
                  {ACHIEVEMENT_GUIDES[selectedGuide].tips.map((tip, idx) => (
                    <ListItem key={idx} sx={{ py: 0.5 }}>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        <Typography sx={{ color: '#00ffc8' }}>💡</Typography>
                      </ListItemIcon>
                      <ListItemText 
                        primary={tip}
                        primaryTypographyProps={{ sx: { color: 'rgba(255,255,255,0.8)', fontSize: '0.9rem', fontStyle: 'italic' } }}
                      />
                    </ListItem>
                  ))}
                </List>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button 
                onClick={() => { setShowGuide(false); setSelectedGuide(null) }} 
                variant="contained" 
                sx={{ bgcolor: '#00e676', color: '#000', fontWeight: 800, '&:hover': { bgcolor: '#00ffa0' } }}
              >
                Đã hiểu
              </Button>
            </DialogActions>
          </Fragment>
        )}
      </Dialog>
    </Container>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box sx={{ mb: 2.5 }}>
      <Typography variant="subtitle2" sx={{ color: 'rgba(255,255,255,0.7)', px: 0.5, mb: 1 }}>{title}</Typography>
      <Paper elevation={0} sx={{ p: 1.25, borderRadius: 2, bgcolor: 'rgba(18,18,18,0.7)', border: '1px solid rgba(255,255,255,0.06)', backdropFilter: 'blur(6px)' }}>
        {children}
      </Paper>
    </Box>
  )
}

function CardsGrid({ items, filter, onSelectGuide }: { items: UiCard[]; filter: 'all' | UiCard['group']; onSelectGuide: (id: AchievementKey) => void }) {
  if (filter !== 'all') {
    // Only render items already filtered by caller
  }
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)' }, gap: 1.25 }}>
      {items.map((c) => (
        <AchievementCard key={c.id} card={c} onSelectGuide={onSelectGuide} />
      ))}
    </Box>
  )
}

function AchievementCard({ card, onSelectGuide }: { card: UiCard; onSelectGuide: (id: AchievementKey) => void }) {
  const percent = Math.max(0, Math.min(100, Math.round((card.progress.current / (card.progress.goal || 1)) * 100)))
  const achieved = card.progress.completed
  return (
    <Box
      onClick={() => onSelectGuide(card.id)}
      sx={{
        p: 1.25,
        borderRadius: 1.5,
        position: 'relative',
        border: '1px solid',
        borderColor: achieved ? 'rgba(0,230,118,0.5)' : 'rgba(255,255,255,0.06)',
        bgcolor: achieved ? 'rgba(0,230,118,0.08)' : 'rgba(255,255,255,0.035)',
        boxShadow: achieved ? '0 0 20px rgba(0,230,118,0.2)' : 'none',
        transform: 'translateZ(0)',
        transition: 'transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease',
        cursor: 'pointer',
        '&:hover': { transform: 'scale(1.04)', boxShadow: '0 10px 30px rgba(0,255,200,0.12)' }
      }}
    >
      <Stack spacing={0.75} alignItems="center">
        <Tooltip title={achieved ? 'Đã đạt' : 'Chưa đạt'}>
          <Box sx={{
            fontSize: 22,
            filter: achieved ? 'drop-shadow(0 0 8px rgba(0,255,200,0.6))' : 'grayscale(0.6) opacity(0.7)',
            transform: achieved ? 'rotate(0deg)' : 'none',
            transition: 'filter 240ms ease, transform 400ms ease'
          }}>{card.icon}</Box>
        </Tooltip>
        <Typography variant="caption" align="center" sx={{ minHeight: 28, color: achieved ? '#eafffb' : 'rgba(255,255,255,0.7)', fontWeight: 700 }}>
          {card.title}
        </Typography>
        <LinearProgress
          variant="determinate"
          value={percent}
          sx={{
            width: '100%', height: 8, borderRadius: 999,
            bgcolor: 'rgba(255,255,255,0.06)',
            '& .MuiLinearProgress-bar': { background: 'linear-gradient(90deg, #00e676, #00ffc8)' }
          }}
        />
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>{card.progress.current}/{card.progress.goal}</Typography>
      </Stack>
      {achieved && (
        <Box sx={{ position: 'absolute', inset: 0, borderRadius: 1.5, boxShadow: 'inset 0 0 40px rgba(0,255,200,0.08)', pointerEvents: 'none' }} />
      )}
    </Box>
  )
}

function inferGoalFromId(id: AchievementKey): number {
  switch (id) {
    case '7days': return 7
    case '30days': return 30
    case '50sessions': return 50
    case '3000kcal': return 3000
    case '5000kcal': return 5000
    case '100km': return 100
    case '200km': return 200
    case '10challenges': return 10
    case '5community': return 5
    default: return 0
  }
}

// Map legacy Firestore doc ids (e.g., ach-001) to canonical keys used by UI
function mapLegacyIdToKey(id: string): AchievementKey | null {
  const norm = (id || '').trim().toLowerCase().replace(/_/g, '-')
  switch (norm) {
    case 'ach-001': return '7days'
    case 'ach-002': return '30days'
    case 'ach-003': return '50sessions'
    case 'ach-004': return '3000kcal'
    case 'ach-005': return '5000kcal'
    case 'ach-006': return '100km'
    case 'ach-007': return '200km'
    case 'ach-008': return '10challenges'
    case 'ach-009': return '5community'
    default: return null
  }
}

// Map achievement title from admin templates to canonical key
function mapTitleToKey(title?: string): AchievementKey | null {
  const t = (title || '').toLowerCase().trim()
  if (!t) return null
  if (t.includes('7 ngày') || t.includes('7 day')) return '7days'
  if (t.includes('30 ngày') || t.includes('30 day')) return '30days'
  if (t.includes('50 buổi') || t.includes('50 sessions') || t.includes('50 buoi')) return '50sessions'
  if (t.includes('3000') && (t.includes('kcal') || t.includes('calo'))) return '3000kcal'
  if (t.includes('5000') && (t.includes('kcal') || t.includes('calo'))) return '5000kcal'
  if (t.includes('100km') || t.includes('100 km')) return '100km'
  if (t.includes('200km') || t.includes('200 km')) return '200km'
  if (t.includes('10 thử thách') || t.includes('10 challenges')) return '10challenges'
  if (t.includes('5 hoạt động cộng đồng') || t.includes('5 community')) return '5community'
  return null
}

function getGroupFromKey(key: AchievementKey): 'consistency' | 'energy' | 'challenge' {
  switch (key) {
    case '7days':
    case '30days':
    case '50sessions':
      return 'consistency'
    case '3000kcal':
    case '5000kcal':
    case '100km':
    case '200km':
      return 'energy'
    case '10challenges':
    case '5community':
    default:
      return 'challenge'
  }
}

function getDefaultTitle(key: AchievementKey): string {
  switch (key) {
    case '7days': return '7 ngày liên tiếp'
    case '30days': return '30 ngày liên tiếp'
    case '50sessions': return '50 buổi tập'
    case '3000kcal': return '3000 kcal đốt cháy'
    case '5000kcal': return '5000 kcal đốt cháy'
    case '100km': return '100 km chạy'
    case '200km': return '200 km chạy'
    case '10challenges': return 'Hoàn thành 10 thử thách'
    case '5community': return 'Tham gia 5 hoạt động cộng đồng'
  }
}

function getDefaultIcon(key: AchievementKey): string {
  switch (key) {
    case '7days': return '🏅'
    case '30days': return '🥇'
    case '50sessions': return '🏆'
    case '3000kcal': return '⚡'
    case '5000kcal': return '🔥'
    case '100km': return '👟'
    case '200km': return '🚀'
    case '10challenges': return '🎯'
    case '5community': return '🤝'
  }
}

function filterLabel(f: 'all' | UiCard['group']) {
  if (f === 'all') return 'Tất cả'
  if (f === 'consistency') return 'Kiên trì'
  if (f === 'energy') return 'Năng lượng'
  return 'Thử thách'
}

function cycleFilter(setter: (v: any) => void, current: 'all' | UiCard['group']) {
  const order: ('all' | UiCard['group'])[] = ['all', 'consistency', 'energy', 'challenge']
  const idx = order.indexOf(current)
  const next = order[(idx + 1) % order.length]
  setter(next)
}

// Minimal soft confetti without external deps
function triggerSoftConfetti() {
  try {
    const root = document.body
    const container = document.createElement('div')
    container.style.position = 'fixed'
    container.style.inset = '0'
    container.style.pointerEvents = 'none'
    container.style.zIndex = '9999'
    root.appendChild(container)
    const colors = ['#00e676', '#00ffc8', '#ffffff']
    const num = 30
    for (let i = 0; i < num; i++) {
      const el = document.createElement('div')
      const size = 6 + Math.random() * 8
      el.style.position = 'absolute'
      el.style.left = Math.random() * 100 + 'vw'
      el.style.top = '-2vh'
      el.style.width = size + 'px'
      el.style.height = size + 'px'
      el.style.borderRadius = '2px'
      el.style.background = colors[i % colors.length]
      el.style.boxShadow = '0 0 8px rgba(0,255,200,0.6)'
      el.style.opacity = '0.9'
      el.style.transform = `rotate(${Math.random() * 360}deg)`
      el.style.transition = 'transform 1200ms ease-out, top 1200ms ease-out, opacity 1200ms ease-out'
      container.appendChild(el)
      setTimeout(() => {
        el.style.top = 100 + 'vh'
        el.style.transform = `translateX(${(Math.random() - 0.5) * 200}px) rotate(${Math.random() * 720}deg)`
        el.style.opacity = '0'
      }, 20)
    }
    setTimeout(() => { root.removeChild(container) }, 1400)
  } catch {}
}


