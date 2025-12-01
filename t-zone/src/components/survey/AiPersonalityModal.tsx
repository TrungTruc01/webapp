import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

export type AiMode = 'friendly' | 'strict' | 'cold'

interface AiPersonalityModalProps {
  open: boolean
  currentMode?: AiMode
  savingMode?: AiMode | null
  onClose: () => void
  onSelect: (mode: AiMode) => void
}

const AI_MODES: Array<{
  id: AiMode
  emoji: string
  title: string
  description: string
}> = [
  {
    id: 'friendly',
    emoji: '😊',
    title: 'Dễ thương',
    description: 'Ấm áp, động viên liên tục và hay dùng emoji',
  },
  {
    id: 'strict',
    emoji: '💪',
    title: 'Nghiêm khắc',
    description: 'Kỷ luật, thẳng thắn và luôn đẩy bạn tiến lên',
  },
  {
    id: 'cold',
    emoji: '🧊',
    title: 'Lạnh lùng',
    description: 'Ngắn gọn, chuyên nghiệp và tập trung dữ liệu',
  },
]

const AiPersonalityModal: React.FC<AiPersonalityModalProps> = ({
  open,
  currentMode,
  savingMode,
  onClose,
  onSelect,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="w-full max-w-xl rounded-3xl bg-[#0f172a] border border-white/10 shadow-2xl overflow-hidden"
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
              <div>
                <p className="text-sm uppercase tracking-wide text-mint-400 font-semibold">
                  Cá nhân hóa AI
                </p>
                <h2 className="text-2xl font-bold text-white mt-1">
                  Chọn tính cách trợ lý của bạn
                </h2>
              </div>
              <button
                className="p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors text-gray-300"
                onClick={onClose}
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-5">
              <p className="text-gray-300 text-sm leading-relaxed">
                Vừa hoàn tất khảo sát, đây là lúc chọn phong cách giao tiếp cho AI Coach.
                Bạn vẫn có thể thay đổi lại trong <strong>Cài đặt &gt; AI</strong>.
              </p>

              <div className="grid gap-4">
                {AI_MODES.map((mode) => {
                  const isActive = currentMode === mode.id
                  const isSaving = savingMode === mode.id
                  return (
                    <button
                      key={mode.id}
                      className={`text-left rounded-2xl border transition-all p-4 bg-white/5 hover:bg-white/10 ${
                        isActive
                          ? 'border-mint-400/60 shadow-[0_10px_35px_rgba(16,185,129,0.2)]'
                          : 'border-white/10'
                      } ${isSaving ? 'opacity-60 cursor-wait' : ''}`}
                      onClick={() => !isSaving && onSelect(mode.id)}
                      disabled={!!savingMode}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-3xl">{mode.emoji}</span>
                        <div>
                          <p className="text-white font-semibold text-lg flex items-center gap-2">
                            {mode.title}
                            {isActive && (
                              <span className="text-xs font-medium text-mint-400 bg-mint-400/10 px-2 py-0.5 rounded-full">
                                Đã chọn
                              </span>
                            )}
                          </p>
                          <p className="text-gray-400 text-sm">{mode.description}</p>
                        </div>
                      </div>
                      {isSaving && (
                        <p className="mt-3 text-xs text-mint-300 uppercase tracking-wide">
                          Đang lưu lựa chọn...
                        </p>
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/10">
                <p className="text-xs text-gray-400">
                  * Chúng tôi dùng lựa chọn này để điều chỉnh giọng điệu AI Coach phù hợp bạn hơn.
                </p>
                <button
                  className="text-sm font-medium text-gray-300 hover:text-white transition-colors"
                  onClick={onClose}
                  disabled={!!savingMode}
                >
                  Để sau
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default AiPersonalityModal

