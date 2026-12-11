import { useEffect, useState } from 'react';
import { NATURE_ROOMS } from '../data/natureRooms';
import {
  GamePatternRates,
  GatewayUpiConfig,
  PatternKey,
  PaymentGateway,
  UpiGatewayKey,
  WalletState,
  WithdrawMethod,
} from '../types/arcade';
import { DEFAULT_PATTERN_RATES } from '../utils/slotEngine';
import { formatRupees, roundRupees } from '../utils/formatCurrency';
import { GatewayLogo } from './PaymentLogos';

export type ModalType = 'deposit' | 'withdraw' | 'history' | 'admin' | null;
export type PlayerHistoryFilter = 'ALL' | 'DEPOSIT' | 'WITHDRAW' | 'PENDING';

interface WalletModalsProps {
  activeModal: ModalType;
  wallet: WalletState;
  historyFilter?: PlayerHistoryFilter;
  initialProofPaymentId?: string | null;
  onClose: () => void;
  onOpenPendingProofHistory: (paymentId?: string | null) => void;
  onInitiateDeposit: (amount: number, gateway: PaymentGateway, upiIdOverride?: string) => string | null;
  onUploadDepositProof: (paymentId: string, utrNumber: string, screenshotDataUrl: string) => void;
  onWithdrawRequest: (details: {
    method: WithdrawMethod;
    amount: number;
    accountHolderName?: string;
    upiId?: string;
    bankAccountNumber?: string;
    ifscCode?: string;
  }) => void;
  onAdminLogin: (adminId: string, passcode: string) => boolean;
  onAdminLogout: () => void;
  onApprovePayment: (paymentId: string) => void;
  onRejectPayment: (paymentId: string) => void;
  onApproveAllPayments: () => void;
  onAdminAddFundToGameId: (gameId: string, amount: number, utrNumber: string) => void;
  onUpdateGamePatternRates: (roomId: number, rates: GamePatternRates) => void;
  onApplyPatternRatesToAll: (rates: GamePatternRates) => void;
  onUpdateAdminSettings: (settings: {
    adminUpiId: string;
    vipLevel: number;
    adminPasscode?: string;
  }) => void;
  onUpdateGatewayUpi: (gateway: UpiGatewayKey, config: GatewayUpiConfig) => void;
  onAddManualUpi: (upiId: string) => void;
  onSelectManualUpi: (upiId: string) => void;
  onRemoveManualUpi: (upiId: string) => void;
  onGrantBonus: (tokens: number, freeSpins: number) => void;
  onResetDemo: () => void;
}

const DEPOSIT_PACKS = [100, 500, 1000, 5000, 10000];
const GATEWAYS: Array<{ id: UpiGatewayKey; subtitle: string; placeholder: string }> = [
  { id: 'Paytm', subtitle: 'Paytm UPI', placeholder: 'e.g. merchant@paytm' },
  { id: 'PhonePe', subtitle: 'PhonePe UPI', placeholder: 'e.g. merchant@ybl' },
  { id: 'Google Pay', subtitle: 'GPay UPI', placeholder: 'e.g. merchant@okaxis' },
];

const PATTERN_FIELDS: Array<{
  key: PatternKey;
  label: string;
  hint: string;
}> = [
  {
    key: 'horizontal',
    label: '3+ Reel Straight Line',
    hint: 'Reel 1 symbol matching across Reels 1→3 or 1→4',
  },
  {
    key: 'diagonal',
    label: 'Cross Line',
    hint: 'Reel 1 diagonal cross match across ≥3 reels',
  },
  {
    key: 'scatter',
    label: 'Scatter / Bonus (₹0 Value)',
    hint: '3× incl. Reel 1 awards +6 Free Spins (₹0 cash value)',
  },
];

const PATTERN_PRESETS: Array<{ label: string; rates: GamePatternRates }> = [
  {
    label: 'Default (1%)',
    rates: { horizontal: 0.5, vertical: 0, diagonal: 0.5, cluster: 0, scatter: 1 },
  },
  {
    label: 'Zero (0%)',
    rates: { horizontal: 0, vertical: 0, diagonal: 0, cluster: 0, scatter: 0 },
  },
  {
    label: 'Balanced (15%)',
    rates: { horizontal: 8, vertical: 0, diagonal: 7, cluster: 0, scatter: 5 },
  },
  {
    label: 'High (50%)',
    rates: { horizontal: 26, vertical: 0, diagonal: 24, cluster: 0, scatter: 15 },
  },
];

async function compressScreenshotToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Empty image file.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height, 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function WalletModals({
  activeModal,
  wallet,
  historyFilter = 'ALL',
  initialProofPaymentId = null,
  onClose,
  onOpenPendingProofHistory,
  onInitiateDeposit,
  onUploadDepositProof,
  onWithdrawRequest,
  onAdminLogin,
  onAdminLogout,
  onApprovePayment,
  onRejectPayment,
  onApproveAllPayments,
  onAdminAddFundToGameId,
  onUpdateGamePatternRates,
  onApplyPatternRatesToAll,
  onUpdateAdminSettings,
  onUpdateGatewayUpi,
  onAddManualUpi,
  onSelectManualUpi,
  onRemoveManualUpi,
  onGrantBonus,
  onResetDemo,
}: WalletModalsProps) {
  const bonusBalance = Math.min(wallet.balance, Math.max(0, wallet.bonusBalance ?? 0));
  const withdrawableBalance = Math.max(0, roundRupees(wallet.balance - bonusBalance));

  // Deposit form state (no UTR needed during deposit initiation)
  const [selectedUpiKey, setSelectedUpiKey] = useState<string | null>(null);
  const [depositAmount, setDepositAmount] = useState<string>('500');
  const [depositCreatedInfo, setDepositCreatedInfo] = useState<{
    id: string;
    amount: number;
    gateway: PaymentGateway;
    upiId: string;
  } | null>(null);

  // Payment History & Pending Proof upload state
  const [playerHistoryTab, setPlayerHistoryTab] = useState<PlayerHistoryFilter>('ALL');
  const [activePendingPaymentId, setActivePendingPaymentId] = useState<string | null>(null);
  const [depositRef, setDepositRef] = useState<string>('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string>('');
  const [screenshotFileName, setScreenshotFileName] = useState<string>('');
  const [isReadingScreenshot, setIsReadingScreenshot] = useState(false);
  const [depositError, setDepositError] = useState<string>('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedUpiValue, setCopiedUpiValue] = useState<string | null>(null);
  const [previewScreenshotUrl, setPreviewScreenshotUrl] = useState<string | null>(null);
  const [submittedDepositReceipt, setSubmittedDepositReceipt] = useState<{
    amount: number;
    utr: string;
    gateway: PaymentGateway;
    screenshotDataUrl: string;
  } | null>(null);

  // Withdraw form state (Two types accepted: UPI ID or Bank Account + IFSC)
  const [withdrawMethod, setWithdrawMethod] = useState<WithdrawMethod>('UPI');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('50');
  const [withdrawUpiId, setWithdrawUpiId] = useState<string>('');
  const [accountHolderName, setAccountHolderName] = useState<string>('');
  const [bankAccountNumber, setBankAccountNumber] = useState<string>('');
  const [ifscCode, setIfscCode] = useState<string>('');
  const [withdrawError, setWithdrawError] = useState<string>('');

  // Admin auth & workspace state
  const [adminIdInput, setAdminIdInput] = useState('');
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminLoginError, setAdminLoginError] = useState('');
  const [adminTab, setAdminTab] = useState<'payments' | 'patterns' | 'ledger' | 'settings'>(
    'payments'
  );

  // Admin Payments: filter + direct Game ID fund credit
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | 'PENDING' | 'DEPOSIT' | 'WITHDRAW'>('ALL');
  const [paymentSearch, setPaymentSearch] = useState('');
  const [fundGameIdInput, setFundGameIdInput] = useState('');
  const [fundUtrInput, setFundUtrInput] = useState('');
  const [fundAmountInput, setFundAmountInput] = useState('500');
  const [fundError, setFundError] = useState('');

  // Per-game pattern rates editor
  const [editingRoomId, setEditingRoomId] = useState<number>(wallet.selectedRoomId);
  const [draftRates, setDraftRates] = useState<GamePatternRates>(
    wallet.gamePatternRates[wallet.selectedRoomId] ?? DEFAULT_PATTERN_RATES
  );

  // Admin UPI & System settings
  const [gatewayUpiDrafts, setGatewayUpiDrafts] = useState<Record<UpiGatewayKey, string>>({
    Paytm: wallet.gatewayUpis.Paytm.upiId,
    PhonePe: wallet.gatewayUpis.PhonePe.upiId,
    'Google Pay': wallet.gatewayUpis['Google Pay'].upiId,
  });
  const [newUpiInput, setNewUpiInput] = useState<string>('');
  const [vipLevelInput, setVipLevelInput] = useState<number>(wallet.vipLevel);
  const [newAdminPasscode, setNewAdminPasscode] = useState<string>('');

  useEffect(() => {
    setGatewayUpiDrafts({
      Paytm: wallet.gatewayUpis.Paytm.upiId,
      PhonePe: wallet.gatewayUpis.PhonePe.upiId,
      'Google Pay': wallet.gatewayUpis['Google Pay'].upiId,
    });
  }, [
    wallet.gatewayUpis.Paytm.upiId,
    wallet.gatewayUpis.PhonePe.upiId,
    wallet.gatewayUpis['Google Pay'].upiId,
  ]);

  useEffect(() => {
    if (activeModal === 'deposit') {
      setSelectedUpiKey(null);
      setDepositCreatedInfo(null);
      setCopiedUpi(false);
      setCopiedUpiValue(null);
      setDepositAmount('500');
      setDepositError('');
    } else if (activeModal === 'history') {
      setPlayerHistoryTab(historyFilter);
      setActivePendingPaymentId(initialProofPaymentId ?? null);
      setSubmittedDepositReceipt(null);
      setDepositRef('');
      setScreenshotDataUrl('');
      setScreenshotFileName('');
      setIsReadingScreenshot(false);
      setDepositError('');
      setCopiedUpi(false);
      setPreviewScreenshotUrl(null);
    } else if (activeModal === 'withdraw') {
      setWithdrawError('');
      setWithdrawAmount(
        withdrawableBalance >= 50
          ? String(Math.min(500, Math.max(50, Math.floor(withdrawableBalance))))
          : '50'
      );
    } else if (activeModal === 'admin') {
      setAdminIdInput('');
      setAdminPinInput('');
      setAdminLoginError('');
      setNewUpiInput('');
      setNewAdminPasscode('');
      setFundGameIdInput(wallet.account?.accountId ?? '');
      setFundUtrInput('');
      setFundAmountInput('500');
      setFundError('');
      setPaymentSearch('');
      setPreviewScreenshotUrl(null);
      setVipLevelInput(wallet.vipLevel);
      setEditingRoomId(wallet.selectedRoomId);
      setDraftRates(wallet.gamePatternRates[wallet.selectedRoomId] ?? DEFAULT_PATTERN_RATES);
      setGatewayUpiDrafts({
        Paytm: wallet.gatewayUpis.Paytm.upiId,
        PhonePe: wallet.gatewayUpis.PhonePe.upiId,
        'Google Pay': wallet.gatewayUpis['Google Pay'].upiId,
      });
    }
  }, [
    activeModal,
    historyFilter,
    initialProofPaymentId,
    wallet.vipLevel,
    withdrawableBalance,
    wallet.selectedRoomId,
    wallet.gamePatternRates,
    wallet.account?.accountId,
    wallet.gatewayUpis,
  ]);

  if (!activeModal) return null;

  const pendingPayments = wallet.payments.filter((p) => p.status === 'PENDING');
  const approvablePendingCount = pendingPayments.filter(
    (p) => p.type === 'WITHDRAW' || (Boolean(p.referenceId.trim()) && Boolean(p.screenshotDataUrl))
  ).length;
  const playerAllPayments = wallet.payments.filter(
    (p) =>
      (Boolean(wallet.account?.accountId) && p.playerAccountId === wallet.account?.accountId) ||
      (Boolean(wallet.account?.email) && p.playerEmail === wallet.account?.email)
  );
  const playerDepositCount = playerAllPayments.filter((p) => p.type === 'DEPOSIT').length;
  const playerWithdrawCount = playerAllPayments.filter((p) => p.type === 'WITHDRAW').length;
  const playerPendingCount = playerAllPayments.filter((p) => p.status === 'PENDING').length;
  const playerFilteredPayments = playerAllPayments.filter((p) => {
    if (playerHistoryTab === 'DEPOSIT') return p.type === 'DEPOSIT';
    if (playerHistoryTab === 'WITHDRAW') return p.type === 'WITHDRAW';
    if (playerHistoryTab === 'PENDING') return p.status === 'PENDING';
    return true;
  });
  const activePendingPayment = activePendingPaymentId
    ? wallet.payments.find((p) => p.id === activePendingPaymentId && p.status === 'PENDING') ?? null
    : null;
  const filteredPayments = wallet.payments.filter((p) => {
    if (paymentFilter === 'PENDING' && p.status !== 'PENDING') return false;
    if (paymentFilter === 'DEPOSIT' && p.type !== 'DEPOSIT') return false;
    if (paymentFilter === 'WITHDRAW' && p.type !== 'WITHDRAW') return false;
    const q = paymentSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (p.playerAccountId ?? '').toLowerCase().includes(q) ||
      p.playerEmail.toLowerCase().includes(q) ||
      p.referenceId.toLowerCase().includes(q) ||
      (p.upiId ?? '').toLowerCase().includes(q) ||
      (p.bankAccountNumber ?? '').toLowerCase().includes(q) ||
      (p.ifscCode ?? '').toLowerCase().includes(q)
    );
  });

  const editingRoom = NATURE_ROOMS.find((r) => r.id === editingRoomId) ?? NATURE_ROOMS[0];
  const combinedLineChance = Math.min(
    100,
    Number((draftRates.horizontal + draftRates.diagonal).toFixed(1))
  );

  const allDepositUpis: Array<{
    key: string;
    gateway: PaymentGateway;
    label: string;
    subtitle: string;
    upiId: string;
  }> = [];

  for (const gw of GATEWAYS) {
    const cfg = wallet.gatewayUpis[gw.id];
    const cleanUpi = cfg?.upiId.trim() ?? '';
    if (cfg?.enabled && cleanUpi) {
      allDepositUpis.push({
        key: gw.id,
        gateway: gw.id,
        label: gw.id,
        subtitle: gw.subtitle,
        upiId: cleanUpi,
      });
    }
  }

  for (const savedUpi of wallet.savedUpiIds ?? []) {
    const clean = savedUpi.trim();
    if (!clean) continue;
    const alreadyListed = allDepositUpis.some(
      (item) => item.upiId.toLowerCase() === clean.toLowerCase()
    );
    if (!alreadyListed) {
      allDepositUpis.push({
        key: `vault-${clean}`,
        gateway: 'UPI Vault',
        label: 'Merchant UPI',
        subtitle: 'All UPI Apps',
        upiId: clean,
      });
    }
  }

  const hasAnyActiveGateway = allDepositUpis.length > 0;
  const selectedUpiOption =
    allDepositUpis.find((u) => u.key === selectedUpiKey) ?? allDepositUpis[0] ?? null;

  const safeDepositNum = Math.max(100, Math.min(10000, Math.floor(Number(depositAmount) || 100)));

  const buildUpiAppLinks = (upiId: string, amount: number, fallbackGateway: PaymentGateway) => {
    const note = `Yono180 Deposit ${wallet.account?.accountId ?? ''}`.trim();
    const params = `pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
      'Yono180'
    )}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;
    return [
      {
        id: 'paytm',
        name: 'Paytm',
        gateway: 'Paytm' as PaymentGateway,
        href: `paytmmp://pay?${params}`,
        cls: 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/40 text-sky-200',
      },
      {
        id: 'phonepe',
        name: 'PhonePe',
        gateway: 'PhonePe' as PaymentGateway,
        href: `phonepe://pay?${params}`,
        cls: 'bg-purple-500/15 hover:bg-purple-500/25 border-purple-400/40 text-purple-200',
      },
      {
        id: 'gpay',
        name: 'Google Pay',
        gateway: 'Google Pay' as PaymentGateway,
        href: `tez://upi/pay?${params}`,
        cls: 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/40 text-emerald-200',
      },
      {
        id: 'any',
        name: 'Other UPI',
        gateway: fallbackGateway,
        href: `upi://pay?${params}`,
        cls: 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/40 text-amber-200',
      },
    ];
  };

  const upiToCopy =
    depositCreatedInfo?.upiId || activePendingPayment?.upiId || selectedUpiOption?.upiId || '';

  const copyUpiText = async (targetUpi: string) => {
    if (!targetUpi) return;
    try {
      await navigator.clipboard.writeText(targetUpi);
    } catch {
      // Clipboard fallback ignored
    }
    setCopiedUpiValue(targetUpi);
    setCopiedUpi(true);
    setTimeout(() => {
      setCopiedUpi(false);
      setCopiedUpiValue((prev) => (prev === targetUpi ? null : prev));
    }, 2000);
  };

  const handleCopyUpi = () => {
    void copyUpiText(upiToCopy);
  };

  const handleDirectAppClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    upiItem: { key: string; gateway: PaymentGateway; upiId: string },
    appGateway: PaymentGateway
  ) => {
    const amt = Math.floor(Number(depositAmount));
    if (!Number.isFinite(amt) || amt < 100 || amt > 10000) {
      e.preventDefault();
      setDepositError('Enter a deposit amount between ₹100 and ₹10,000.');
      return;
    }
    setDepositError('');
    setSelectedUpiKey(upiItem.key);
    const createdId = onInitiateDeposit(amt, appGateway, upiItem.upiId);
    if (createdId) {
      setDepositCreatedInfo({
        id: createdId,
        amount: amt,
        gateway: appGateway,
        upiId: upiItem.upiId,
      });
    }
  };

  const handleStartPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUpiOption) {
      setDepositError('No active UPI ID configured. Admin must set up UPI access first.');
      return;
    }
    const amt = Math.floor(Number(depositAmount));
    if (!Number.isFinite(amt) || amt < 100 || amt > 10000) {
      setDepositError('Enter a deposit amount between ₹100 and ₹10,000.');
      return;
    }
    setDepositError('');
    const createdId = onInitiateDeposit(amt, selectedUpiOption.gateway, selectedUpiOption.upiId);
    if (createdId) {
      setDepositCreatedInfo({
        id: createdId,
        amount: amt,
        gateway: selectedUpiOption.gateway,
        upiId: selectedUpiOption.upiId,
      });
    }
  };

  const handleScreenshotFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setDepositError('Please upload an image file (PNG, JPG, WebP) for the payment screenshot.');
      return;
    }
    setDepositError('');
    setIsReadingScreenshot(true);
    try {
      const compressed = await compressScreenshotToDataUrl(file);
      setScreenshotDataUrl(compressed);
      setScreenshotFileName(file.name);
    } catch {
      setDepositError('Could not process screenshot image. Try another image.');
    } finally {
      setIsReadingScreenshot(false);
    }
  };

  const handlePendingProofSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePendingPayment) return;
    const cleanUtr = depositRef.trim().toUpperCase();
    if (!/^[A-Z0-9]{8,22}$/.test(cleanUtr)) {
      setDepositError('Enter a valid UTR number (8–22 letters/digits from your payment app).');
      return;
    }
    if (
      wallet.payments.some(
        (p) => p.id !== activePendingPayment.id && p.referenceId && p.referenceId.toUpperCase() === cleanUtr
      )
    ) {
      setDepositError('This UTR number has already been submitted.');
      return;
    }
    if (!screenshotDataUrl) {
      setDepositError('Payment screenshot upload is mandatory when payment is pending.');
      return;
    }
    setDepositError('');
    onUploadDepositProof(activePendingPayment.id, cleanUtr, screenshotDataUrl);
    setSubmittedDepositReceipt({
      amount: activePendingPayment.amount,
      utr: cleanUtr,
      gateway: activePendingPayment.gateway,
      screenshotDataUrl,
    });
    setActivePendingPaymentId(null);
  };

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (withdrawableBalance < 50) {
      setWithdrawError(
        `Bonus amount cannot be withdrawn. Withdrawable balance is ${formatRupees(withdrawableBalance)}.`
      );
      return;
    }
    const amt = Math.floor(Number(withdrawAmount));
    if (!Number.isFinite(amt) || amt < 50) {
      setWithdrawError('Minimum withdrawal is ₹50.');
      return;
    }
    if (amt > withdrawableBalance) {
      setWithdrawError(
        `Bonus amount cannot be withdrawn. Maximum withdrawable balance is ${formatRupees(withdrawableBalance)}.`
      );
      return;
    }

    if (withdrawMethod === 'UPI') {
      const cleanUpi = withdrawUpiId.trim();
      if (!/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/.test(cleanUpi)) {
        setWithdrawError('Enter a valid UPI ID (e.g. name@paytm or 9876543210@ybl).');
        return;
      }
      setWithdrawError('');
      onWithdrawRequest({
        method: 'UPI',
        amount: amt,
        upiId: cleanUpi,
        accountHolderName: accountHolderName.trim() || undefined,
      });
      onClose();
      return;
    }

    const cleanHolder = accountHolderName.trim();
    if (cleanHolder.length < 2) {
      setWithdrawError('Enter the Bank Account Holder Name.');
      return;
    }
    const cleanAcc = bankAccountNumber.replace(/\D/g, '');
    if (cleanAcc.length < 9 || cleanAcc.length > 18) {
      setWithdrawError('Enter a valid Bank Account Number (9–18 digits).');
      return;
    }
    const cleanIfsc = ifscCode.trim().toUpperCase();
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      setWithdrawError('Enter a valid 11-character IFSC Code (e.g. SBIN0001234).');
      return;
    }
    setWithdrawError('');
    onWithdrawRequest({
      method: 'BANK',
      amount: amt,
      accountHolderName: cleanHolder,
      bankAccountNumber: cleanAcc,
      ifscCode: cleanIfsc,
    });
    onClose();
  };

  const handleAdminAddFundSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = fundGameIdInput.trim().toUpperCase();
    const cleanUtr = fundUtrInput.trim().toUpperCase();
    const cleanAmt = Math.floor(Number(fundAmountInput));

    if (!/^YN180-[A-Z0-9]{4,10}$/.test(cleanId)) {
      setFundError('Enter a valid Game ID (e.g. YN180-123456).');
      return;
    }
    if (!/^[A-Z0-9]{6,22}$/.test(cleanUtr)) {
      setFundError('Enter the verified UTR number (6–22 chars).');
      return;
    }
    if (!Number.isFinite(cleanAmt) || cleanAmt < 1 || cleanAmt > 500000) {
      setFundError('Enter a valid fund amount (₹1 – ₹5,00,000).');
      return;
    }
    setFundError('');
    onAdminAddFundToGameId(cleanId, cleanAmt, cleanUtr);
    setFundUtrInput('');
  };

  const handleAdminLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onAdminLogin(adminIdInput, adminPinInput);
    if (!ok) {
      setAdminLoginError('Invalid Admin ID or Passcode.');
    } else {
      setAdminLoginError('');
      setAdminPinInput('');
    }
  };

  const handleSelectEditingRoom = (nextRoomId: number) => {
    setEditingRoomId(nextRoomId);
    setDraftRates(wallet.gamePatternRates[nextRoomId] ?? DEFAULT_PATTERN_RATES);
  };

  const handlePatternValueChange = (key: PatternKey, rawVal: number) => {
    const safe = Number.isFinite(rawVal)
      ? Math.max(0, Math.min(100, Math.round(rawVal * 10) / 10))
      : 0;
    setDraftRates((prev) => ({ ...prev, [key]: safe }));
  };

  const handleAdminSaveSystem = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateAdminSettings({
      adminUpiId: wallet.adminUpiId,
      vipLevel: Math.max(1, Math.min(10, vipLevelInput)),
      adminPasscode: newAdminPasscode.trim() ? newAdminPasscode.trim() : undefined,
    });
    setNewAdminPasscode('');
  };

  const handleManualUpiAdd = () => {
    const trimmed = newUpiInput.trim();
    if (!trimmed) return;
    onAddManualUpi(trimmed);
    setNewUpiInput('');
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      {/* DEPOSIT MODAL (NO UTR NEEDED DURING DEPOSIT) */}
      {activeModal === 'deposit' && (
        <div className="glass-panel rounded-3xl max-w-lg w-full p-6 border border-emerald-500/25 shadow-2xl my-auto">
          <div className="flex items-center justify-between pb-3.5 border-b border-emerald-500/15">
            <div>
              <h3 className="font-display text-lg font-bold text-white">Deposit Funds</h3>
              <p className="text-xs text-emerald-200/65 mt-0.5">
                No UTR number needed during deposit
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close deposit modal"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-emerald-300/80 hover:text-white hover:bg-emerald-500/15 text-xl leading-none cursor-pointer"
            >
              &times;
            </button>
          </div>

          {depositCreatedInfo ? (
            <div className="mt-5 space-y-4">
              <div className="p-4 rounded-2xl bg-amber-500/12 border border-amber-400/35 text-center space-y-1.5">
                <h4 className="font-display text-base font-bold text-white">
                  Deposit Request Created (Pending)
                </h4>
                <p className="text-xs text-amber-200/85">
                  Complete your payment via Paytm, PhonePe, or Google Pay, then upload UTR number &amp; screenshot in History.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-950/85 border border-emerald-500/20 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-emerald-300/70">Game ID</span>
                  <span className="font-mono-tabular font-bold text-white">
                    {wallet.account?.accountId ?? 'YN180-GUEST'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-emerald-300/70">Gateway</span>
                  <span className="font-semibold text-white">{depositCreatedInfo.gateway}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-emerald-300/70">Amount</span>
                  <span className="font-mono-tabular font-bold text-amber-300">
                    ₹{depositCreatedInfo.amount.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-emerald-300/70 shrink-0">Pay To UPI</span>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-tabular text-emerald-200 truncate">
                      {depositCreatedInfo.upiId}
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyUpiText(depositCreatedInfo.upiId)}
                      className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/35 text-[10px] font-semibold text-emerald-200 shrink-0 cursor-pointer"
                    >
                      {copiedUpiValue === depositCreatedInfo.upiId ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1.5 border-t border-emerald-500/15">
                  <span className="text-emerald-300/70">Status</span>
                  <span className="font-semibold text-amber-300">Pending (Proof Needed)</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-950/75 border border-emerald-500/15 space-y-2">
                <div className="text-[11px] font-semibold text-emerald-200/80">
                  Direct Open UPI App (₹{depositCreatedInfo.amount.toLocaleString()})
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {buildUpiAppLinks(
                    depositCreatedInfo.upiId,
                    depositCreatedInfo.amount,
                    depositCreatedInfo.gateway
                  ).map((app) => (
                    <a
                      key={app.id}
                      href={app.href}
                      className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold text-center transition-colors ${app.cls}`}
                    >
                      {app.name}
                    </a>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/20 text-emerald-200 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPendingProofHistory(depositCreatedInfo.id)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Upload UTR &amp; Screenshot in History
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleStartPayment} noValidate className="mt-4 space-y-4">
              {/* Step 1: Select Amount First */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label className="text-xs font-semibold text-emerald-200/90" htmlFor="depositAmtInput">
                    1. Click or Enter Deposit Amount (₹100 – ₹10,000)
                  </label>
                  {wallet.account?.accountId && (
                    <span className="text-[11px] font-mono-tabular text-amber-300 font-bold">
                      ID: {wallet.account.accountId}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-2.5">
                  {DEPOSIT_PACKS.map((pack) => (
                    <button
                      key={pack}
                      type="button"
                      onClick={() => {
                        setDepositError('');
                        setDepositAmount(String(pack));
                      }}
                      className={`py-2.5 rounded-xl text-xs font-mono-tabular font-bold border transition-colors cursor-pointer ${
                        Number(depositAmount) === pack
                          ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-md shadow-emerald-950/60'
                          : 'bg-slate-950/75 text-emerald-200 border-emerald-500/20 hover:border-emerald-400/50'
                      }`}
                    >
                      ₹{pack.toLocaleString()}
                    </button>
                  ))}
                </div>
                <input
                  id="depositAmtInput"
                  type="number"
                  min={100}
                  max={10000}
                  value={depositAmount}
                  onChange={(e) => {
                    setDepositError('');
                    setDepositAmount(e.target.value);
                  }}
                  required
                  className="w-full bg-slate-950/85 border border-emerald-500/25 rounded-xl px-3.5 py-2.5 text-sm font-mono-tabular text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              {/* Step 2: All Configured UPI IDs + Direct App Launchers */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="text-xs font-semibold text-emerald-200/90">
                    2. All UPI IDs &amp; Direct App Access (₹{safeDepositNum.toLocaleString()})
                  </div>
                  <span className="text-[10px] text-emerald-300/70">
                    {allDepositUpis.length} active
                  </span>
                </div>

                {hasAnyActiveGateway ? (
                  <div className="space-y-2.5 max-h-[42vh] overflow-y-auto pr-0.5">
                    {allDepositUpis.map((item) => {
                      const isSelected = selectedUpiOption?.key === item.key;
                      const isCopied = copiedUpiValue === item.upiId;
                      const appLinks = buildUpiAppLinks(item.upiId, safeDepositNum, item.gateway);
                      return (
                        <div
                          key={item.key}
                          onClick={() => {
                            setSelectedUpiKey(item.key);
                            setDepositError('');
                          }}
                          className={`p-3 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                            isSelected
                              ? 'bg-emerald-500/12 border-emerald-400/60 shadow-lg shadow-emerald-950/40'
                              : 'bg-slate-950/80 border-emerald-500/20 hover:border-emerald-400/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <GatewayLogo gateway={item.gateway} size="sm" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold text-white">{item.label}</span>
                                  <span className="text-[10px] text-emerald-300/65">
                                    · {item.subtitle}
                                  </span>
                                </div>
                                <div className="font-mono-tabular text-xs sm:text-sm font-bold text-amber-300 truncate">
                                  {item.upiId}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedUpiKey(item.key);
                                void copyUpiText(item.upiId);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/35 text-emerald-200 text-[11px] font-semibold shrink-0 cursor-pointer"
                            >
                              {isCopied ? 'Copied' : 'Copy UPI'}
                            </button>
                          </div>

                          <div className="pt-2 border-t border-emerald-500/15 space-y-1.5">
                            <div className="text-[10px] font-medium text-emerald-200/75">
                              Tap to open app directly for ₹{safeDepositNum.toLocaleString()}:
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                              {appLinks.map((app) => (
                                <a
                                  key={app.id}
                                  href={app.href}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDirectAppClick(e, item, app.gateway);
                                  }}
                                  className={`px-2 py-2 rounded-xl border text-[11px] font-bold text-center transition-colors ${app.cls}`}
                                >
                                  {app.name}
                                </a>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-5 rounded-2xl bg-slate-950/65 border border-emerald-500/15 text-center text-xs text-emerald-200/75">
                    No payment UPI is configured yet. Admin must set up{' '}
                    <strong>Paytm</strong>, <strong>PhonePe</strong>, or{' '}
                    <strong>Google Pay</strong> UPI access in the Admin Console.
                  </div>
                )}
              </div>

              <div className="p-3 rounded-2xl bg-slate-950/75 border border-emerald-500/15 text-[11px] text-emerald-200/75">
                No UTR number is needed during deposit. If payment stays pending, upload your UTR number and screenshot from Payment History (Pending).
              </div>

              {depositError && (
                <div className="text-xs font-medium text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-3 py-2">
                  {depositError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/20 text-emerald-200 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedUpiOption}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Pay ₹{safeDepositNum.toLocaleString()}
                  {selectedUpiOption ? ` (${selectedUpiOption.label})` : ''}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* PLAYER PAYMENT HISTORY MODAL (DEPOSIT, WITHDRAWAL & PENDING UTR/SCREENSHOT UPLOAD) */}
      {activeModal === 'history' && (
        <div className="glass-panel rounded-3xl max-w-2xl w-full p-6 border border-emerald-500/25 shadow-2xl my-auto">
          <div className="flex items-center justify-between pb-3.5 border-b border-emerald-500/15">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Payment History (Deposit &amp; Withdrawal)
              </h3>
              <p className="text-xs text-emerald-200/65 mt-0.5">
                {activePendingPayment
                  ? 'Upload UTR number and payment screenshot for your pending deposit'
                  : `Game ID: ${wallet.account?.accountId ?? 'YN180-GUEST'} · Manage deposits & withdrawals`}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close payment history modal"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-emerald-300/80 hover:text-white hover:bg-emerald-500/15 text-xl leading-none cursor-pointer"
            >
              &times;
            </button>
          </div>

          {submittedDepositReceipt ? (
            <div className="mt-5 space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-500/12 border border-emerald-400/35 text-center space-y-1.5">
                <h4 className="font-display text-base font-bold text-white">
                  UTR &amp; Screenshot Uploaded
                </h4>
                <p className="text-xs text-emerald-200/80">
                  Admin will verify your UTR and screenshot and add funds to your Game ID.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-950/85 border border-emerald-500/20 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-emerald-300/70">Payment Gateway</span>
                  <span className="font-semibold text-white">{submittedDepositReceipt.gateway}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-emerald-300/70">Amount</span>
                  <span className="font-mono-tabular font-bold text-amber-300">
                    ₹{submittedDepositReceipt.amount.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-emerald-300/70">UTR Number</span>
                  <span className="font-mono-tabular font-bold text-emerald-300">
                    {submittedDepositReceipt.utr}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1.5 border-t border-emerald-500/15">
                  <span className="text-emerald-300/70">Payment Screenshot</span>
                  <img
                    src={submittedDepositReceipt.screenshotDataUrl}
                    alt="Uploaded payment screenshot"
                    className="w-12 h-12 rounded-lg object-cover border border-emerald-400/35"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedDepositReceipt(null);
                    setActivePendingPaymentId(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/20 text-emerald-200 text-xs font-semibold cursor-pointer"
                >
                  Back to History
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : activePendingPayment ? (
            <form onSubmit={handlePendingProofSubmit} noValidate className="mt-4 space-y-4">
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/35 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <GatewayLogo gateway={activePendingPayment.gateway} size="sm" />
                    <div>
                      <div className="text-xs font-bold text-white">
                        Pending Deposit · ₹{activePendingPayment.amount.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-amber-200/85">
                        {activePendingPayment.gateway} · {activePendingPayment.createdAt}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActivePendingPaymentId(null);
                      setDepositError('');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-500/25 text-[11px] font-semibold text-emerald-200 cursor-pointer"
                  >
                    &larr; All History
                  </button>
                </div>

                {activePendingPayment.upiId && (
                  <div className="pt-2 border-t border-amber-400/20 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] text-emerald-300/70 block">Pay To UPI ID</span>
                        <span className="font-mono-tabular font-semibold text-amber-300 truncate block">
                          {activePendingPayment.upiId}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/35 text-emerald-200 text-[11px] font-semibold shrink-0 cursor-pointer"
                      >
                        {copiedUpi ? 'Copied' : 'Copy UPI'}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {buildUpiAppLinks(
                        activePendingPayment.upiId,
                        activePendingPayment.amount,
                        activePendingPayment.gateway
                      ).map((app) => (
                        <a
                          key={app.id}
                          href={app.href}
                          className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold text-center transition-colors ${app.cls}`}
                        >
                          {app.name}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label
                  className="block text-xs font-medium text-emerald-200/85 mb-1.5"
                  htmlFor="historyUtrInput"
                >
                  1. Submit UTR Number <span className="text-rose-400">*</span>
                </label>
                <input
                  id="historyUtrInput"
                  type="text"
                  maxLength={22}
                  value={depositRef}
                  onChange={(e) => {
                    setDepositError('');
                    setDepositRef(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase());
                  }}
                  placeholder="Enter 12-digit UTR number from payment app"
                  required
                  className="w-full bg-slate-950/85 border border-emerald-400/45 rounded-xl px-3.5 py-2.5 text-sm font-mono-tabular text-white focus:outline-none focus:border-emerald-300"
                />
              </div>

              <div>
                <label
                  className="block text-xs font-medium text-emerald-200/85 mb-1.5"
                  htmlFor="historyScreenshotInput"
                >
                  2. Upload Payment Screenshot <span className="text-rose-400">*</span>
                </label>
                <div className="p-3 rounded-2xl bg-slate-950/85 border border-dashed border-emerald-400/40 space-y-2.5">
                  <input
                    id="historyScreenshotInput"
                    type="file"
                    accept="image/*"
                    onChange={handleScreenshotFileChange}
                    className="block w-full text-xs text-emerald-200/85 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border file:border-emerald-400/40 file:text-xs file:font-bold file:bg-emerald-500/20 file:text-emerald-200 hover:file:bg-emerald-500/30 cursor-pointer"
                  />
                  {isReadingScreenshot && (
                    <div className="text-[11px] text-amber-300">Processing screenshot...</div>
                  )}
                  {screenshotDataUrl && (
                    <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-emerald-500/15">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={screenshotDataUrl}
                          alt="Payment screenshot preview"
                          className="w-14 h-14 rounded-xl object-cover border border-emerald-400/40 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-emerald-300">
                            Screenshot Ready
                          </div>
                          <div className="text-[11px] text-emerald-200/65 truncate">
                            {screenshotFileName || 'Uploaded image'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setScreenshotDataUrl('');
                          setScreenshotFileName('');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-400/35 text-rose-200 text-[11px] font-semibold cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {depositError && (
                <div className="text-xs font-medium text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-3 py-2">
                  {depositError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setActivePendingPaymentId(null);
                    setDepositError('');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/20 text-emerald-200 text-xs font-semibold cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isReadingScreenshot}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Submit UTR &amp; Screenshot
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap items-center gap-1.5 bg-slate-950/75 p-2 rounded-2xl border border-emerald-500/15">
                {(
                  [
                    { id: 'ALL', label: `All (${playerAllPayments.length})` },
                    { id: 'DEPOSIT', label: `Deposit (${playerDepositCount})` },
                    { id: 'WITHDRAW', label: `Withdrawal (${playerWithdrawCount})` },
                    { id: 'PENDING', label: `Pending (${playerPendingCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPlayerHistoryTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      playerHistoryTab === tab.id
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-900 text-emerald-200/80 border-emerald-500/20 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                {playerFilteredPayments.length === 0 ? (
                  <div className="py-10 text-center text-xs text-emerald-300/60">
                    No {playerHistoryTab === 'ALL' ? 'deposit or withdrawal' : playerHistoryTab.toLowerCase()} records found.
                  </div>
                ) : (
                  playerFilteredPayments.map((p) => {
                    const needsProof =
                      p.type === 'DEPOSIT' &&
                      p.status === 'PENDING' &&
                      (!p.referenceId.trim() || !p.screenshotDataUrl);

                    return (
                      <div
                        key={p.id}
                        className={`p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                          needsProof
                            ? 'bg-amber-500/10 border-amber-400/35'
                            : 'bg-slate-950/75 border-emerald-500/15'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <GatewayLogo gateway={p.gateway} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-white">
                                {p.type === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'} · {p.gateway}
                              </span>
                              <span
                                className={`font-mono-tabular font-bold ${
                                  p.type === 'DEPOSIT' ? 'text-emerald-300' : 'text-rose-300'
                                }`}
                              >
                                {p.type === 'DEPOSIT' ? '+' : '-'}₹{p.amount.toLocaleString()}
                              </span>
                            </div>
                            {p.type === 'WITHDRAW' ? (
                              <div className="text-[11px] text-amber-200/80 font-mono-tabular truncate">
                                {p.bankAccountNumber
                                  ? `${p.createdAt} · A/C ${p.bankAccountNumber} · IFSC ${p.ifscCode} · Ref: ${p.referenceId}`
                                  : `${p.createdAt} · UPI: ${p.upiId} · Ref: ${p.referenceId}`}
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 flex-wrap text-[11px] text-emerald-300/75 font-mono-tabular">
                                <span className="truncate">
                                  {p.createdAt} · UTR: {p.referenceId || 'Not Uploaded'}
                                </span>
                                {p.screenshotDataUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setPreviewScreenshotUrl(p.screenshotDataUrl ?? null)}
                                    className="px-2 py-0.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-[10px] font-semibold cursor-pointer"
                                  >
                                    View Screenshot
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          {needsProof ? (
                            <button
                              type="button"
                              onClick={() => {
                                setActivePendingPaymentId(p.id);
                                setDepositRef('');
                                setScreenshotDataUrl('');
                                setScreenshotFileName('');
                                setDepositError('');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap"
                            >
                              Upload UTR &amp; Screenshot
                            </button>
                          ) : (
                            <span
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                                p.status === 'APPROVED'
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                                  : p.status === 'REJECTED'
                                  ? 'bg-rose-500/15 text-rose-300 border-rose-400/40'
                                  : 'bg-amber-500/15 text-amber-300 border-amber-400/40'
                              }`}
                            >
                              {p.status}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* WITHDRAW MODAL (TWO TYPES: UPI ID OR BANK ACCOUNT + IFSC · BONUS EXCLUDED) */}
      {activeModal === 'withdraw' && (
        <div className="glass-panel rounded-3xl max-w-md w-full p-6 border border-rose-400/25 shadow-2xl my-auto">
          <div className="flex items-center justify-between pb-3.5 border-b border-emerald-500/15">
            <div>
              <h3 className="font-display text-lg font-bold text-white">Withdraw Funds</h3>
              <p className="text-[11px] text-emerald-200/65 mt-0.5">
                UPI ID or Bank Account · Approved by Admin · Bonus excluded
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close withdraw modal"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-emerald-300/80 hover:text-white hover:bg-emerald-500/15 text-xl leading-none cursor-pointer"
            >
              &times;
            </button>
          </div>

          <div className="mt-4 p-3.5 rounded-2xl bg-slate-950/85 border border-emerald-500/15 space-y-2.5">
            <div className="flex items-center justify-between border-b border-emerald-500/10 pb-2">
              <div className="text-[11px] text-emerald-300/70">Game ID</div>
              <div className="font-mono-tabular text-xs font-bold text-white">
                {wallet.account?.accountId ?? 'YN180-GUEST'}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[10px] text-emerald-300/65">Total Balance</div>
                <div className="font-mono-tabular text-xs font-bold text-white mt-0.5">
                  {formatRupees(wallet.balance)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-amber-300/80">Bonus (Locked)</div>
                <div className="font-mono-tabular text-xs font-bold text-amber-300 mt-0.5">
                  {formatRupees(bonusBalance)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-emerald-300/80">Withdrawable</div>
                <div className="font-mono-tabular text-xs font-bold text-emerald-300 mt-0.5">
                  {formatRupees(withdrawableBalance)}
                </div>
              </div>
            </div>
          </div>

          {bonusBalance > 0 && (
            <div className="mt-3 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-200/90">
              Bonus amount ({formatRupees(bonusBalance)}) cannot be withdrawn. Only deposited &amp; winning cash is withdrawable.
            </div>
          )}

          {/* Withdrawal Method Switcher (Any One Accepted: UPI ID or Bank Account) */}
          <div className="mt-4 grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-950/90 border border-emerald-500/20">
            <button
              type="button"
              onClick={() => {
                setWithdrawMethod('UPI');
                setWithdrawError('');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                withdrawMethod === 'UPI'
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'text-emerald-200/75 hover:text-white'
              }`}
            >
              UPI ID
            </button>
            <button
              type="button"
              onClick={() => {
                setWithdrawMethod('BANK');
                setWithdrawError('');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                withdrawMethod === 'BANK'
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'text-emerald-200/75 hover:text-white'
              }`}
            >
              Bank Account
            </button>
          </div>

          <form onSubmit={handleWithdrawSubmit} noValidate className="mt-3.5 space-y-3.5">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-emerald-200/85" htmlFor="withdrawAmt">
                  Amount (Min ₹50) <span className="text-rose-400">*</span>
                </label>
                <div className="flex items-center gap-1.5">
                  {[
                    { label: '25%', val: Math.floor(withdrawableBalance * 0.25) },
                    { label: '50%', val: Math.floor(withdrawableBalance * 0.5) },
                    { label: 'Max', val: Math.floor(withdrawableBalance) },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={withdrawableBalance < 50}
                      onClick={() => {
                        setWithdrawError('');
                        setWithdrawAmount(String(Math.max(50, preset.val)));
                      }}
                      className="px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-emerald-500/20 text-[11px] font-medium text-emerald-200 cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="withdrawAmt"
                type="number"
                min={50}
                max={Math.max(50, Math.floor(withdrawableBalance))}
                value={withdrawAmount}
                onChange={(e) => {
                  setWithdrawError('');
                  setWithdrawAmount(e.target.value);
                }}
                required
                className="w-full bg-slate-950/85 border border-emerald-500/25 rounded-xl px-3.5 py-2.5 text-sm font-mono-tabular text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            {withdrawMethod === 'UPI' ? (
              <>
                <div>
                  <label
                    className="block text-xs font-medium text-emerald-200/85 mb-1.5"
                    htmlFor="withdrawUpi"
                  >
                    Your UPI ID <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="withdrawUpi"
                    type="text"
                    value={withdrawUpiId}
                    onChange={(e) => {
                      setWithdrawError('');
                      setWithdrawUpiId(e.target.value.replace(/\s+/g, ''));
                    }}
                    placeholder="e.g. yourname@paytm or 9876543210@ybl"
                    required
                    className="w-full bg-slate-950/85 border border-emerald-500/25 rounded-xl px-3.5 py-2.5 text-sm font-mono-tabular text-white placeholder-emerald-400/30 focus:outline-none focus:border-emerald-400"
                  />
                </div>

                <div>
                  <label
                    className="block text-xs font-medium text-emerald-200/85 mb-1.5"
                    htmlFor="withdrawUpiHolder"
                  >
                    Receiver Name (Optional)
                  </label>
                  <input
                    id="withdrawUpiHolder"
                    type="text"
                    value={accountHolderName}
                    onChange={(e) => {
                      setWithdrawError('');
                      setAccountHolderName(e.target.value);
                    }}
                    placeholder="Registered UPI holder name"
                    className="w-full bg-slate-950/85 border border-emerald-500/25 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-emerald-400/30 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label
                    className="block text-xs font-medium text-emerald-200/85 mb-1.5"
                    htmlFor="withdrawHolder"
                  >
                    Account Holder Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="withdrawHolder"
                    type="text"
                    value={accountHolderName}
                    onChange={(e) => {
                      setWithdrawError('');
                      setAccountHolderName(e.target.value);
                    }}
                    placeholder="Full name as per bank passbook"
                    required
                    className="w-full bg-slate-950/85 border border-emerald-500/25 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-emerald-400/30 focus:outline-none focus:border-emerald-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      className="block text-xs font-medium text-emerald-200/85 mb-1.5"
                      htmlFor="withdrawBankAcc"
                    >
                      Bank Account Number <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="withdrawBankAcc"
                      type="tel"
                      inputMode="numeric"
                      maxLength={18}
                      value={bankAccountNumber}
                      onChange={(e) => {
                        setWithdrawError('');
                        setBankAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 18));
                      }}
                      placeholder="9–18 digit A/C No."
                      required
                      className="w-full bg-slate-950/85 border border-emerald-500/25 rounded-xl px-3.5 py-2.5 text-sm font-mono-tabular text-white placeholder-emerald-400/30 focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div>
                    <label
                      className="block text-xs font-medium text-emerald-200/85 mb-1.5"
                      htmlFor="withdrawIfsc"
                    >
                      IFSC Code <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="withdrawIfsc"
                      type="text"
                      maxLength={11}
                      value={ifscCode}
                      onChange={(e) => {
                        setWithdrawError('');
                        setIfscCode(
                          e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 11)
                        );
                      }}
                      placeholder="e.g. SBIN0001234"
                      required
                      className="w-full bg-slate-950/85 border border-emerald-500/25 rounded-xl px-3.5 py-2.5 text-sm font-mono-tabular uppercase text-white placeholder-emerald-400/30 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>
              </>
            )}

            {withdrawError && (
              <div className="text-xs font-medium text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-3 py-2">
                {withdrawError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/20 text-emerald-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={withdrawableBalance < 50}
                className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                Submit Withdrawal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SECURED ADMIN CONTROL CENTER (ALL HIDDEN CONTROLS LIVE HERE) */}
      {activeModal === 'admin' && (
        <div className="glass-panel rounded-3xl max-w-3xl w-full p-6 border border-amber-400/30 shadow-2xl my-auto">
          <div className="flex items-center justify-between pb-3.5 border-b border-emerald-500/15">
            <div className="flex items-center gap-2.5">
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5 text-amber-300 fill-none stroke-current"
                strokeWidth="2"
                aria-hidden="true"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0110 0v4" />
              </svg>
              <h3 className="font-display text-lg font-bold text-white">
                {wallet.adminAuthenticated ? 'Admin Control Center' : 'Operator Sign In'}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {wallet.adminAuthenticated && (
                <button
                  type="button"
                  onClick={onAdminLogout}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-400/30 text-amber-200 text-xs font-semibold cursor-pointer"
                >
                  Lock Session
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close admin modal"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-emerald-300/80 hover:text-white hover:bg-emerald-500/15 text-xl leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>
          </div>

          {!wallet.adminAuthenticated ? (
            <form onSubmit={handleAdminLoginSubmit} className="mt-5 space-y-4 max-w-md mx-auto">
              <p className="text-xs text-emerald-200/75 leading-relaxed">
                Restricted operator portal. Sign in to configure per-game pattern win chances,
                manage UPI gateways, review player ledger history, and approve payments.
              </p>

              <div>
                <label
                  className="block text-xs font-medium text-emerald-200/85 mb-1.5"
                  htmlFor="adminLoginId"
                >
                  Admin ID
                </label>
                <input
                  id="adminLoginId"
                  type="text"
                  value={adminIdInput}
                  onChange={(e) => {
                    setAdminLoginError('');
                    setAdminIdInput(e.target.value);
                  }}
                  placeholder="admin@yono180.com"
                  required
                  className="w-full bg-slate-950/90 border border-emerald-500/25 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label
                  className="block text-xs font-medium text-emerald-200/85 mb-1.5"
                  htmlFor="adminLoginPin"
                >
                  Passcode
                </label>
                <input
                  id="adminLoginPin"
                  type="password"
                  value={adminPinInput}
                  onChange={(e) => {
                    setAdminLoginError('');
                    setAdminPinInput(e.target.value);
                  }}
                  placeholder="Enter admin passcode"
                  required
                  className="w-full bg-slate-950/90 border border-emerald-500/25 rounded-xl px-3.5 py-2.5 text-sm font-mono-tabular text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              {adminLoginError && (
                <div className="text-xs font-medium text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-3 py-2">
                  {adminLoginError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/20 text-emerald-200 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Unlock Console
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-4 space-y-4">
              {/* 4-Tab Admin Navigation */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-950/80 border border-emerald-500/15">
                <button
                  type="button"
                  onClick={() => setAdminTab('payments')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    adminTab === 'payments'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-emerald-200/80 hover:text-white'
                  }`}
                >
                  Payments ({pendingPayments.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('patterns')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    adminTab === 'patterns'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-emerald-200/80 hover:text-white'
                  }`}
                >
                  Game &amp; Pattern Odds
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('ledger')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    adminTab === 'ledger'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-emerald-200/80 hover:text-white'
                  }`}
                >
                  Activity Ledger ({wallet.ledger.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('settings')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    adminTab === 'settings'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-emerald-200/80 hover:text-white'
                  }`}
                >
                  UPI &amp; System
                </button>
              </div>

              {/* TAB 1: VERIFY UTR, ADD FUND TO GAME ID & APPROVE WITHDRAWALS */}
              {adminTab === 'payments' && (
                <div className="space-y-3">
                  {/* Direct Admin Fund Add to Game ID after UTR Check */}
                  <form
                    onSubmit={handleAdminAddFundSubmit}
                    noValidate
                    className="p-3.5 rounded-2xl bg-slate-950/80 border border-emerald-500/20 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-200">
                        Check UTR &amp; Add Fund to Game ID
                      </span>
                      {wallet.account?.accountId && (
                        <button
                          type="button"
                          onClick={() => {
                            setFundError('');
                            setFundGameIdInput(wallet.account?.accountId ?? '');
                          }}
                          className="text-[11px] font-mono-tabular text-amber-300 hover:text-amber-200 cursor-pointer"
                        >
                          Use Active: {wallet.account.accountId}
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        value={fundGameIdInput}
                        onChange={(e) => {
                          setFundError('');
                          setFundGameIdInput(e.target.value.toUpperCase());
                        }}
                        placeholder="Game ID (YN180-...)"
                        aria-label="Target Game ID"
                        className="bg-slate-900 border border-emerald-500/25 rounded-xl px-3 py-2 text-xs font-mono-tabular text-white placeholder-emerald-400/35 focus:outline-none focus:border-emerald-400"
                      />
                      <input
                        type="text"
                        value={fundUtrInput}
                        onChange={(e) => {
                          setFundError('');
                          setFundUtrInput(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase());
                        }}
                        placeholder="Verified UTR No."
                        aria-label="Verified UTR Number"
                        className="bg-slate-900 border border-emerald-500/25 rounded-xl px-3 py-2 text-xs font-mono-tabular text-white placeholder-emerald-400/35 focus:outline-none focus:border-emerald-400"
                      />
                      <input
                        type="number"
                        min={1}
                        max={500000}
                        value={fundAmountInput}
                        onChange={(e) => {
                          setFundError('');
                          setFundAmountInput(e.target.value);
                        }}
                        placeholder="Amount (₹)"
                        aria-label="Fund Amount in Rupees"
                        className="bg-slate-900 border border-emerald-500/25 rounded-xl px-3 py-2 text-xs font-mono-tabular text-amber-300 font-bold placeholder-emerald-400/35 focus:outline-none focus:border-emerald-400"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold whitespace-nowrap cursor-pointer"
                      >
                        Add Fund to Game ID
                      </button>
                    </div>
                    {fundError && (
                      <div className="text-[11px] font-medium text-rose-300">{fundError}</div>
                    )}
                  </form>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-950/75 p-3 rounded-2xl border border-emerald-500/15">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['ALL', 'PENDING', 'DEPOSIT', 'WITHDRAW'] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setPaymentFilter(tab)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                            paymentFilter === tab
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-slate-900 text-emerald-200/80 border-emerald-500/20 hover:text-white'
                          }`}
                        >
                          {tab === 'ALL'
                            ? `All (${wallet.payments.length})`
                            : tab === 'PENDING'
                            ? `Pending (${pendingPayments.length})`
                            : tab === 'DEPOSIT'
                            ? 'Deposits'
                            : 'Withdrawals'}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={paymentSearch}
                        onChange={(e) => setPaymentSearch(e.target.value)}
                        placeholder="Search Game ID / UTR / A/C"
                        aria-label="Search payments"
                        className="w-40 sm:w-44 bg-slate-900 border border-emerald-500/20 rounded-xl px-2.5 py-1.5 text-[11px] text-white placeholder-emerald-400/35 focus:outline-none focus:border-emerald-400"
                      />
                      <button
                        type="button"
                        disabled={approvablePendingCount === 0}
                        onClick={onApproveAllPayments}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-slate-950 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                      >
                        Approve Verified ({approvablePendingCount})
                      </button>
                    </div>
                  </div>

                  <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                    {filteredPayments.length === 0 ? (
                      <div className="py-10 text-center text-xs text-emerald-300/60">
                        No matching deposit or withdrawal records found.
                      </div>
                    ) : (
                      filteredPayments.map((p) => {
                        const hasProof =
                          p.type === 'WITHDRAW' ||
                          (Boolean(p.referenceId.trim()) && Boolean(p.screenshotDataUrl));
                        return (
                          <div
                            key={p.id}
                            className="p-3 rounded-2xl bg-slate-950/75 border border-emerald-500/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <GatewayLogo gateway={p.gateway} size="sm" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-white">
                                    {p.type} · {p.gateway}
                                  </span>
                                  <span className="font-mono-tabular text-amber-300 font-bold">
                                    ₹{p.amount.toLocaleString()}
                                  </span>
                                  {p.playerAccountId && (
                                    <span className="font-mono-tabular text-[11px] font-semibold text-emerald-300">
                                      {p.playerAccountId}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-emerald-200/80 truncate">
                                  {p.accountHolderName ? `${p.accountHolderName} · ` : ''}
                                  {p.playerEmail} · +91 {p.playerMobile}
                                </div>
                                {p.type === 'WITHDRAW' ? (
                                  <div className="text-[11px] text-amber-200/85 font-mono-tabular truncate">
                                    {p.bankAccountNumber
                                      ? `Bank A/C: ${p.bankAccountNumber} · IFSC: ${p.ifscCode} · Ref: ${p.referenceId} · ${p.createdAt}`
                                      : `UPI ID: ${p.upiId} · Ref: ${p.referenceId} · ${p.createdAt}`}
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2 flex-wrap text-[11px] text-emerald-300/80 font-mono-tabular">
                                    <span className="truncate">
                                      UTR: {p.referenceId || 'Awaiting Upload'} · UPI: {p.upiId || 'N/A'} · {p.createdAt}
                                    </span>
                                    {p.screenshotDataUrl && (
                                      <button
                                        type="button"
                                        onClick={() => setPreviewScreenshotUrl(p.screenshotDataUrl ?? null)}
                                        className="px-2 py-0.5 rounded-md bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-200 text-[10px] font-semibold cursor-pointer"
                                      >
                                        View Screenshot
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                              {p.status === 'PENDING' ? (
                                <>
                                  {!hasProof && (
                                    <span className="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[10px] font-semibold whitespace-nowrap">
                                      Awaiting Proof
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    disabled={!hasProof}
                                    onClick={() => onApprovePayment(p.id)}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap"
                                  >
                                    {p.type === 'DEPOSIT' ? 'Approve & Add Fund' : 'Approve Withdrawal'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onRejectPayment(p.id)}
                                    className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 font-semibold text-xs cursor-pointer whitespace-nowrap"
                                  >
                                    {p.type === 'WITHDRAW' ? 'Reject & Refund' : 'Reject'}
                                  </button>
                                </>
                              ) : (
                                <span
                                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                                    p.status === 'APPROVED'
                                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                                      : 'bg-rose-500/15 text-rose-300 border-rose-400/40'
                                  }`}
                                >
                                  {p.status}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: PER-GAME & PER-PATTERN WIN CHANCE CONTROLS */}
              {adminTab === 'patterns' && (
                <div className="space-y-4">
                  {/* Game Selector */}
                  <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-emerald-500/15 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex-1 min-w-0">
                        <label
                          htmlFor="adminGameSelector"
                          className="block text-[11px] font-medium text-emerald-300/75 mb-1"
                        >
                          Select Game ({NATURE_ROOMS.length} Titles)
                        </label>
                        <select
                          id="adminGameSelector"
                          value={editingRoomId}
                          onChange={(e) => handleSelectEditingRoom(Number(e.target.value))}
                          className="w-full bg-slate-900 border border-emerald-500/25 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-emerald-400"
                        >
                          {NATURE_ROOMS.map((room) => (
                            <option key={room.id} value={room.id}>
                              [{room.lobby}] {room.code} — {room.name} ({room.series})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:text-right shrink-0">
                        <div className="text-[11px] text-emerald-300/70">Combined Line Chance</div>
                        <div className="text-sm font-mono-tabular font-bold text-amber-300">
                          {combinedLineChance}% · Scatter {draftRates.scatter}%
                        </div>
                      </div>
                    </div>

                    {/* Quick Presets */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-emerald-500/10">
                      <span className="text-[11px] text-emerald-200/70">
                        {editingRoom.id === 31
                          ? 'A♠ K♥ Q♦ J♣ 10♠ 9♥ 8♦ 7♣ 6♠ 5♥ 4♦ · Wild & Gold Wild (2×/4×)'
                          : editingRoom.symbols.join(' ')}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {PATTERN_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setDraftRates({ ...preset.rates })}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-500/20 text-[11px] font-medium text-emerald-200 cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="px-3 py-2 rounded-xl bg-slate-950/65 border border-emerald-500/15 text-[11px] text-emerald-200/80">
                    Win Rule: Bonus Value = ₹0 · Reel 1 must match across ≥3 Straight or Cross Lines · Single-reel &amp; Reel 2/3/4 starts are always Losses.
                  </div>

                  {/* Active Win Pattern Chance Controls */}
                  <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                    {PATTERN_FIELDS.map((field) => {
                      const val = draftRates[field.key];
                      return (
                        <div
                          key={field.key}
                          className="p-3 rounded-2xl bg-slate-950/70 border border-emerald-500/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 sm:w-52">
                            <div className="text-xs font-semibold text-white">{field.label}</div>
                            <div className="text-[11px] text-emerald-300/65">{field.hint}</div>
                          </div>

                          <div className="flex items-center gap-3 flex-1">
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={0.1}
                              value={val}
                              onChange={(e) =>
                                handlePatternValueChange(field.key, Number(e.target.value))
                              }
                              aria-label={`${field.label} win chance slider`}
                              className="flex-1 accent-emerald-400 cursor-pointer"
                            />
                            <div className="relative flex items-center shrink-0">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                step={0.1}
                                value={val}
                                onChange={(e) =>
                                  handlePatternValueChange(field.key, Number(e.target.value))
                                }
                                aria-label={`${field.label} win chance percent`}
                                className="w-20 bg-slate-900 border border-emerald-500/25 rounded-lg pl-2.5 pr-6 py-1.5 text-xs font-mono-tabular font-bold text-amber-300 focus:outline-none focus:border-emerald-400"
                              />
                              <span className="absolute right-2 text-[11px] text-emerald-300/70 pointer-events-none">
                                %
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Save Selected or Apply to All */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-2 border-t border-emerald-500/15">
                    <button
                      type="button"
                      onClick={() => onApplyPatternRatesToAll(draftRates)}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-400/35 text-amber-200 text-xs font-semibold cursor-pointer"
                    >
                      Apply to All {NATURE_ROOMS.length} Games
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateGamePatternRates(editingRoomId, draftRates)}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Save {editingRoom.code} Odds
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: FULL ACTIVITY & SPIN LEDGER (HIDDEN FROM PLAYER SCREEN) */}
              {adminTab === 'ledger' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between bg-slate-950/75 p-3 rounded-2xl border border-emerald-500/15 text-xs">
                    <span className="font-semibold text-white">
                      Spin, Wallet &amp; Admin Activity Log
                    </span>
                    <span className="font-mono-tabular text-emerald-300/75">
                      Spins: {wallet.totalSpins} · Wins: {wallet.totalWins}
                    </span>
                  </div>

                  <div className="max-h-80 overflow-y-auto space-y-1.5 font-mono-tabular text-xs pr-1">
                    {wallet.ledger.length === 0 ? (
                      <div className="py-10 text-center text-emerald-300/60">
                        No activity recorded yet.
                      </div>
                    ) : (
                      wallet.ledger.map((entry) => {
                        const deltaStr =
                          entry.delta > 0
                            ? `+${formatRupees(entry.delta)}`
                            : entry.delta < 0
                            ? `-${formatRupees(Math.abs(entry.delta))}`
                            : '₹0';
                        return (
                          <div
                            key={entry.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-3 py-2 rounded-xl bg-slate-950/70 border border-emerald-500/15"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-emerald-400/60 shrink-0">{entry.timestamp}</span>
                              <span className="text-amber-300 font-semibold shrink-0">
                                [{entry.category}]
                              </span>
                              <span className="text-emerald-50/90 truncate">{entry.description}</span>
                            </div>
                            <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                              <span
                                className={
                                  entry.delta > 0
                                    ? 'text-emerald-300 font-bold'
                                    : entry.delta < 0
                                    ? 'text-rose-300'
                                    : 'text-amber-300'
                                }
                              >
                                {deltaStr}
                              </span>
                              <span className="text-emerald-200/75">
                                {formatRupees(entry.balanceAfter)}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: UPI GATEWAY ACCESS (PAYTM / PHONEPE / GPAY) & SYSTEM SETTINGS */}
              {adminTab === 'settings' && (
                <form onSubmit={handleAdminSaveSystem} className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-emerald-500/15 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-emerald-300/85 font-semibold">
                        UPI Gateway Access Setup (Paytm · PhonePe · Google Pay)
                      </span>
                      <span className="text-[11px] text-amber-300/85">
                        No Default UPI
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {GATEWAYS.map((gw) => {
                        const cfg = wallet.gatewayUpis[gw.id];
                        const draftVal = gatewayUpiDrafts[gw.id] ?? '';
                        const isActive = Boolean(cfg.enabled && cfg.upiId.trim());
                        return (
                          <div
                            key={gw.id}
                            className={`p-2.5 rounded-xl border space-y-2 ${
                              isActive
                                ? 'bg-slate-900/90 border-emerald-400/35'
                                : 'bg-slate-950/80 border-emerald-500/15'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <GatewayLogo gateway={gw.id} size="sm" />
                                <div>
                                  <div className="text-xs font-bold text-white">{gw.id}</div>
                                  <div className="text-[10px] text-emerald-300/65">
                                    {isActive ? `Active: ${cfg.upiId}` : 'Access Disabled'}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                disabled={!draftVal.trim() && !cfg.upiId}
                                onClick={() =>
                                  onUpdateGatewayUpi(gw.id, {
                                    enabled: !cfg.enabled,
                                    upiId: draftVal.trim() || cfg.upiId,
                                  })
                                }
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer disabled:opacity-40 ${
                                  isActive
                                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                    : 'bg-slate-900 text-emerald-200/80 border-emerald-500/25'
                                }`}
                              >
                                {isActive ? 'Access ON' : 'Access OFF'}
                              </button>
                            </div>

                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={draftVal}
                                onChange={(e) =>
                                  setGatewayUpiDrafts((prev) => ({
                                    ...prev,
                                    [gw.id]: e.target.value,
                                  }))
                                }
                                placeholder={gw.placeholder}
                                aria-label={`${gw.id} UPI ID`}
                                className="flex-1 min-w-0 bg-slate-950 border border-emerald-500/25 rounded-lg px-2.5 py-1.5 text-xs font-mono-tabular text-amber-300 placeholder-emerald-400/35 focus:outline-none focus:border-amber-400"
                              />
                              <button
                                type="button"
                                disabled={!draftVal.trim()}
                                onClick={() =>
                                  onUpdateGatewayUpi(gw.id, {
                                    enabled: true,
                                    upiId: draftVal.trim(),
                                  })
                                }
                                className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 text-xs font-bold whitespace-nowrap cursor-pointer"
                              >
                                Save
                              </button>
                              {(cfg.upiId || draftVal) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setGatewayUpiDrafts((prev) => ({ ...prev, [gw.id]: '' }));
                                    onUpdateGatewayUpi(gw.id, { enabled: false, upiId: '' });
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 text-xs font-semibold cursor-pointer"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-2 border-t border-emerald-500/15">
                      <label
                        className="block text-xs font-medium text-emerald-200/85 mb-1.5"
                        htmlFor="manualUpiInput"
                      >
                        Quick Set Same UPI for Paytm, PhonePe &amp; Google Pay
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="manualUpiInput"
                          type="text"
                          value={newUpiInput}
                          onChange={(e) => setNewUpiInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleManualUpiAdd();
                            }
                          }}
                          placeholder="e.g. yono180.pay@okaxis"
                          className="flex-1 min-w-0 bg-slate-900/90 border border-emerald-500/25 rounded-xl px-3 py-2 text-xs font-mono-tabular text-amber-300 placeholder-emerald-400/35 focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="button"
                          onClick={handleManualUpiAdd}
                          disabled={!newUpiInput.trim()}
                          className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          + Apply All 3
                        </button>
                      </div>
                    </div>

                    {wallet.savedUpiIds.length > 0 && (
                      <div className="space-y-1.5 max-h-24 overflow-y-auto pr-0.5">
                        {wallet.savedUpiIds.map((upi) => {
                          const isActive = wallet.adminUpiId === upi;
                          return (
                            <div
                              key={upi}
                              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs ${
                                isActive
                                  ? 'bg-amber-400/10 border-amber-400/45 text-amber-200'
                                  : 'bg-slate-900/70 border-emerald-500/15 text-emerald-100/80'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => onSelectManualUpi(upi)}
                                className="font-mono-tabular truncate text-left flex-1 cursor-pointer hover:text-white"
                              >
                                {upi}
                              </button>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {isActive && (
                                  <span className="text-[10px] font-semibold text-amber-300">
                                    Active
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onRemoveManualUpi(upi)}
                                  aria-label={`Remove ${upi}`}
                                  className="text-rose-300 hover:text-rose-200 px-1 cursor-pointer"
                                >
                                  &times;
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          className="text-xs font-medium text-emerald-200/85"
                          htmlFor="vipLevelSlider"
                        >
                          Player VIP Payout Tier
                        </label>
                        <span className="font-mono-tabular text-xs font-bold text-emerald-300">
                          Level {vipLevelInput}
                        </span>
                      </div>
                      <input
                        id="vipLevelSlider"
                        type="range"
                        min={1}
                        max={10}
                        step={1}
                        value={vipLevelInput}
                        onChange={(e) => setVipLevelInput(Number(e.target.value))}
                        className="w-full accent-emerald-400 cursor-pointer"
                      />
                    </div>

                    <div>
                      <label
                        className="block text-xs font-medium text-emerald-200/85 mb-1"
                        htmlFor="changeAdminPin"
                      >
                        Update Admin Passcode
                      </label>
                      <input
                        id="changeAdminPin"
                        type="password"
                        value={newAdminPasscode}
                        onChange={(e) => setNewAdminPasscode(e.target.value)}
                        placeholder="Leave blank to keep current"
                        className="w-full bg-slate-950/85 border border-emerald-500/25 rounded-xl px-3.5 py-2 text-xs font-mono-tabular text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onGrantBonus(1000, 0)}
                      className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-xs font-semibold cursor-pointer"
                    >
                      +₹1,000 Bonus (Locked)
                    </button>
                    <button
                      type="button"
                      onClick={() => onGrantBonus(0, 6)}
                      className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs font-semibold cursor-pointer"
                    >
                      +6 Free Spins
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-emerald-500/15">
                    <button
                      type="button"
                      onClick={() => {
                        onResetDemo();
                        onClose();
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-200 text-xs font-semibold cursor-pointer"
                    >
                      Reset Player Wallet
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/20 text-emerald-200 text-xs font-semibold cursor-pointer"
                      >
                        Close
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        Save System Settings
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {previewScreenshotUrl && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setPreviewScreenshotUrl(null)}
        >
          <div
            className="glass-panel rounded-2xl max-w-md w-full p-4 border border-emerald-400/35 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Payment Screenshot</span>
              <button
                type="button"
                onClick={() => setPreviewScreenshotUrl(null)}
                className="px-2.5 py-1 rounded-lg bg-slate-900 border border-emerald-500/25 text-xs font-semibold text-emerald-200 cursor-pointer"
              >
                Close
              </button>
            </div>
            <img
              src={previewScreenshotUrl}
              alt="Player deposit screenshot"
              className="w-full max-h-[70vh] object-contain rounded-xl bg-slate-950 border border-emerald-500/20"
            />
          </div>
        </div>
      )}
    </div>
  );
}
