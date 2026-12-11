import { useEffect, useRef, useState } from 'react';
import { WalletState } from '../types/arcade';
import { formatRupees, roundRupees } from '../utils/formatCurrency';

interface CustomerServiceBotProps {
  wallet: WalletState;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenHistory: (filter?: 'ALL' | 'DEPOSIT' | 'WITHDRAW' | 'PENDING') => void;
  onSendSupportNote: (message: string) => void;
}

interface BotActionButton {
  label: string;
  action: 'deposit' | 'withdraw' | 'history_pending' | 'history_all';
}

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  time: string;
  actions?: BotActionButton[];
}

const QUICK_TOPICS: Array<{ label: string; query: string }> = [
  { label: 'Pending UTR & Screenshot', query: 'How do I upload UTR and screenshot for pending deposit?' },
  { label: 'Deposit ₹100–₹10,000', query: 'How does deposit work?' },
  { label: 'Withdraw & Bonus Rule', query: 'Why is bonus locked from withdrawal?' },
  { label: 'My Payment Status', query: 'Check my payment status' },
  { label: 'Game Win Rules', query: 'Explain the slot win rules' },
];

function nowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function CustomerServiceBot({
  wallet,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenHistory,
  onSendSupportNote,
}: CustomerServiceBotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-bot',
      sender: 'bot',
      time: nowTime(),
      text: `Hello${wallet.account ? ` ${wallet.account.accountId}` : ''}! I am the Yono180 Support Bot. Ask me about deposits, uploading UTR & screenshots on pending payments, bank withdrawals, or game rules.`,
    },
  ]);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const playerPayments = wallet.payments.filter(
    (p) =>
      (Boolean(wallet.account?.accountId) && p.playerAccountId === wallet.account?.accountId) ||
      (Boolean(wallet.account?.email) && p.playerEmail === wallet.account?.email)
  );
  const pendingProofDeposits = playerPayments.filter(
    (p) =>
      p.type === 'DEPOSIT' &&
      p.status === 'PENDING' &&
      (!p.referenceId.trim() || !p.screenshotDataUrl)
  );
  const pendingReviewCount = playerPayments.filter((p) => p.status === 'PENDING').length;

  const bonusBalance = Math.min(wallet.balance, Math.max(0, wallet.bonusBalance ?? 0));
  const withdrawableBalance = Math.max(0, roundRupees(wallet.balance - bonusBalance));

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages.length]);

  const buildBotReply = (rawQuery: string): Omit<ChatMessage, 'id' | 'sender' | 'time'> => {
    const q = rawQuery.trim().toLowerCase();

    if (q.includes('utr') || q.includes('screenshot') || q.includes('proof')) {
      if (pendingProofDeposits.length > 0) {
        const latest = pendingProofDeposits[0];
        return {
          text: `You have ${pendingProofDeposits.length} pending deposit(s) awaiting proof (latest: ₹${latest.amount.toLocaleString()} via ${latest.gateway}). Open Payment History → Pending and tap "Upload UTR & Screenshot" to submit both for Admin approval.`,
          actions: [{ label: 'Open Pending History', action: 'history_pending' }],
        };
      }
      return {
        text: 'No UTR number is needed when starting a deposit. Once a deposit is in Pending status, go to Payment History → Pending and upload both your UTR number and payment screenshot.',
        actions: [
          { label: 'Open Deposit', action: 'deposit' },
          { label: 'Open Payment History', action: 'history_all' },
        ],
      };
    }

    if (q.includes('status') || q.includes('pending') || q.includes('history') || q.includes('check')) {
      if (playerPayments.length === 0) {
        return {
          text: 'You have no deposit or withdrawal records yet. Tap Deposit to add ₹100 – ₹10,000 via Paytm, PhonePe, or Google Pay.',
          actions: [{ label: 'Open Deposit', action: 'deposit' }],
        };
      }
      const latest = playerPayments[0];
      return {
        text: `Account ${wallet.account?.accountId ?? 'YN180'} has ${playerPayments.length} payment record(s) and ${pendingReviewCount} pending item(s). Latest: ${latest.type} ₹${latest.amount.toLocaleString()} (${latest.status})${
          latest.type === 'DEPOSIT' && latest.status === 'PENDING' && (!latest.referenceId || !latest.screenshotDataUrl)
            ? ' — UTR & Screenshot still needed.'
            : '.'
        }`,
        actions: [
          {
            label: pendingProofDeposits.length > 0 ? 'Upload on Pending' : 'View Payment History',
            action: pendingProofDeposits.length > 0 ? 'history_pending' : 'history_all',
          },
        ],
      };
    }

    if (
      q.includes('deposit') ||
      q.includes('upi') ||
      q.includes('paytm') ||
      q.includes('phonepe') ||
      q.includes('gpay') ||
      q.includes('google')
    ) {
      const activeGateways = (['Paytm', 'PhonePe', 'Google Pay'] as const).filter(
        (g) => wallet.gatewayUpis[g]?.enabled && wallet.gatewayUpis[g]?.upiId.trim()
      );
      return {
        text: `Deposits support ₹100 to ₹10,000. Active gateways right now: ${
          activeGateways.length > 0 ? activeGateways.join(', ') : 'None configured by Admin yet'
        }. You do not need to enter a UTR number while initiating the deposit — after paying, upload your UTR & screenshot from Payment History (Pending).`,
        actions: [
          { label: 'Open Deposit', action: 'deposit' },
          { label: 'Open Pending History', action: 'history_pending' },
        ],
      };
    }

    if (
      q.includes('withdraw') ||
      q.includes('bonus') ||
      q.includes('bank') ||
      q.includes('ifsc') ||
      q.includes('balance')
    ) {
      return {
        text: `Total Balance: ${formatRupees(wallet.balance)} | Bonus (Non-Withdrawable): ${formatRupees(
          bonusBalance
        )} | Withdrawable Cash: ${formatRupees(
          withdrawableBalance
        )}. Minimum withdrawal is ₹50 and requires Account Holder Name, Bank Account Number, and IFSC Code for Admin approval.`,
        actions: [{ label: 'Open Withdraw', action: 'withdraw' }],
      };
    }

    if (q.includes('win') || q.includes('rule') || q.includes('slot') || q.includes('reel')) {
      return {
        text: 'Cash wins require Reel 1 (column 1) to align across 3 or more reels on a straight or diagonal cross line. Single-reel matches or matches starting on Reels 2, 3, or 4 are losses. Bonus/Scatter symbols have ₹0 cash value and award +6 Free Spins when 3+ include Reel 1.',
      };
    }

    onSendSupportNote(rawQuery.trim());
    return {
      text: `Your message has been logged for ${
        wallet.account?.accountId ?? 'your Game ID'
      }. You can check your Payment History (Deposit & Withdrawal) or choose a quick topic below for instant help.`,
      actions: [
        { label: 'Payment History', action: 'history_all' },
        { label: 'Open Deposit', action: 'deposit' },
      ],
    };
  };

  const handleSendQuery = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      time: nowTime(),
    };
    const replyPayload = buildBotReply(trimmed);
    const botMsg: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      sender: 'bot',
      time: nowTime(),
      ...replyPayload,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInputText('');
  };

  const handleActionClick = (action: BotActionButton['action']) => {
    setIsOpen(false);
    if (action === 'deposit') onOpenDeposit();
    else if (action === 'withdraw') onOpenWithdraw();
    else if (action === 'history_pending') onOpenHistory('PENDING');
    else onOpenHistory('ALL');
  };

  return (
    <div className="fixed bottom-4 right-4 z-[55] flex flex-col items-end gap-2.5">
      {isOpen && (
        <div
          className="glass-panel rounded-2xl w-[calc(100vw-2rem)] sm:w-96 border border-emerald-400/35 shadow-2xl overflow-hidden flex flex-col max-h-[78vh]"
          role="dialog"
          aria-label="Customer Service Bot"
        >
          {/* Bot Header */}
          <div className="px-4 py-3 bg-[#071c14] border-b border-emerald-500/20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/45 flex items-center justify-center text-emerald-300 shrink-0">
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2">
                  <path d="M12 2a4 4 0 014 4v1h1a3 3 0 013 3v6a3 3 0 01-3 3H7a3 3 0 01-3-3v-6a3 3 0 013-3h1V6a4 4 0 014-4z" />
                  <circle cx="9.5" cy="12.5" r="1" fill="currentColor" />
                  <circle cx="14.5" cy="12.5" r="1" fill="currentColor" />
                  <path d="M9.5 16h5" strokeLinecap="round" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  Customer Service Bot
                </div>
                <div className="text-[10px] text-emerald-300/80 font-mono-tabular truncate">
                  24/7 Support · {wallet.account?.accountId ?? 'Guest'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close Customer Service Bot"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-emerald-200/80 hover:text-white hover:bg-emerald-500/15 text-lg leading-none cursor-pointer"
            >
              &times;
            </button>
          </div>

          {/* Quick Topics */}
          <div className="px-3 py-2 bg-slate-950/75 border-b border-emerald-500/15 flex flex-wrap gap-1.5">
            {QUICK_TOPICS.map((topic) => (
              <button
                key={topic.label}
                type="button"
                onClick={() => handleSendQuery(topic.query)}
                className="px-2 py-1 rounded-lg bg-[#0a2319] hover:bg-[#103627] border border-emerald-500/25 text-[10px] font-semibold text-emerald-200 cursor-pointer"
              >
                {topic.label}
              </button>
            ))}
          </div>

          {/* Chat Thread */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-slate-950/60 min-h-[210px] max-h-72">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed border ${
                    msg.sender === 'user'
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-white'
                      : 'bg-[#081b13] border-emerald-500/20 text-emerald-100/95'
                  }`}
                >
                  <div>{msg.text}</div>
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-emerald-500/15">
                      {msg.actions.map((act) => (
                        <button
                          key={act.label}
                          type="button"
                          onClick={() => handleActionClick(act.action)}
                          className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-bold cursor-pointer"
                        >
                          {act.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <span className="text-[9px] text-emerald-300/50 mt-0.5 px-1 font-mono-tabular">
                  {msg.time}
                </span>
              </div>
            ))}
            <div ref={listEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendQuery(inputText);
            }}
            className="p-2.5 bg-[#071c14] border-t border-emerald-500/20 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask about deposit, UTR, withdrawal..."
              aria-label="Ask customer service bot"
              className="flex-1 min-w-0 bg-slate-950/90 border border-emerald-500/25 rounded-xl px-3 py-2 text-xs text-white placeholder-emerald-400/35 focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-slate-950 text-xs font-bold cursor-pointer shrink-0"
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* Floating Bot Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="px-3.5 py-2.5 rounded-2xl bg-[#071e15] hover:bg-[#0d3023] border border-emerald-400/50 shadow-2xl flex items-center gap-2 text-xs font-bold text-white cursor-pointer"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-emerald-300 fill-none stroke-current" strokeWidth="2">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>Customer Service</span>
        {pendingProofDeposits.length > 0 && (
          <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-extrabold font-mono-tabular">
            {pendingProofDeposits.length}
          </span>
        )}
      </button>
    </div>
  );
}
