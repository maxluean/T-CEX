import React, { useState, useEffect, useRef } from 'react';
import { 
  TreePine, 
  Wallet, 
  MapPin, 
  Leaf, 
  BarChart3, 
  CheckCircle2, 
  Search, 
  ShoppingCart, 
  LogOut, 
  Menu, 
  X,
  Upload,
  FileText,
  TrendingUp,
  User,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Banknote,
  History,
  Calculator,
  Loader2,
  Sparkles,
  Camera,
  Trash2,
  Scan,
  Satellite,
  ChevronRight,
  MoreHorizontal,
  Mail,
  Lock,
  UserPlus,
  LogIn,
  Eye,
  EyeOff,
  AlertTriangle,
  CreditCard,
  ArrowUpRight,
  ArrowDownLeft,
  QrCode
} from 'lucide-react';

// --- Mock Database (Simulating SQL Schema) ---
const INITIAL_DB = {
  users: [
    { id: 'u1', name: 'ลุงมี ใจดี', email: 'farmer@tcex.com', password: '123', role: 'farmer', balance: 5000, wallet_address: '0x123...abc' },
    { id: 'u2', name: 'Green Factory Co., Ltd.', email: 'buyer@tcex.com', password: '123', role: 'buyer', balance: 1000000, credits_owned: 0 },
    { id: 'u3', name: 'System Admin', email: 'admin@tcex.com', password: '123', role: 'admin' }
  ],
  projects: [
    { 
      id: 'p1', 
      owner_id: 'u1', 
      name: 'สวนยางพาราชุมพร แปลง 1', 
      location: 'ปะทิว, ชุมพร', 
      lat: 10.875,
      lng: 99.376,
      area: 15, 
      type: 'สวนยางพารา',
      status: 'verified', // pending, verified, rejected, needs_info
      image: 'https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&q=80&w=800',
      estimated_carbon: 30
    },
    { 
      id: 'p2', 
      owner_id: 'u1', 
      name: 'ป่าชุมชนบ้านนาทุ่ง', 
      location: 'เมือง, ชุมพร', 
      lat: 10.493,
      lng: 99.182,
      area: 50, 
      type: 'ป่าชุมชน',
      status: 'pending', 
      image: 'https://images.unsplash.com/photo-1542601906990-b4d3fb7d5c73?auto=format&fit=crop&q=80&w=800',
      estimated_carbon: 120
    }
  ],
  listings: [
    { id: 'l1', project_id: 'p1', seller_id: 'u1', vintage_year: 2024, total_vol: 30, remaining: 25, price: 250, status: 'active' }
  ],
  transactions: [
    { id: 't1', buyer_id: 'u2', listing_id: 'l1', amount: 5, price: 1250, date: '2024-10-25', status: 'completed' }
  ],
  certificates: [
    { id: 'c1', transaction_id: 't1', owner_id: 'u2', serial: 'T-VER-2024-001-XXXX', amount: 5, retired_at: '2024-10-26' }
  ],
  // New: Wallet Transactions (Deposit/Withdraw)
  wallet_txs: [
    { id: 'w1', user_id: 'u2', type: 'deposit', amount: 1000000, date: '2024-10-01', status: 'completed', method: 'Bank Transfer' },
    { id: 'w2', user_id: 'u1', type: 'withdraw', amount: 2000, date: '2024-10-20', status: 'completed', method: 'PromptPay' }
  ]
};

// --- Utilities ---
const formatCurrency = (amount) => new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' }).format(amount);

// --- Sub-components (Moved outside App to prevent re-render focus loss) ---

const Button = ({ children, variant = 'primary', className = '', ...props }) => {
  const baseClass = "px-6 py-3 rounded-xl font-bold transition-all duration-300 transform active:scale-95 flex items-center justify-center gap-2";
  const variants = {
    primary: "bg-gradient-to-r from-[#34D399] to-[#10B981] text-[#103930] shadow-lg shadow-green-500/20 hover:shadow-green-500/40 hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed",
    secondary: "bg-white text-[#103930] border border-gray-200 hover:border-[#34D399] hover:bg-green-50 shadow-sm",
    dark: "bg-[#103930] text-white shadow-lg shadow-gray-900/20 hover:bg-[#1a5c4d]",
    danger: "bg-red-50 text-red-600 border border-red-100 hover:bg-red-100"
  };
  return (
    <button className={`${baseClass} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

const Card = ({ children, className = '' }) => (
  <div className={`bg-white rounded-2xl border border-gray-100 shadow-xl shadow-gray-200/50 hover:shadow-2xl hover:shadow-gray-200/40 transition-shadow duration-300 ${className}`}>
    {children}
  </div>
);

// --- Wallet Component (Shared) ---
const WalletModal = ({ show, onClose, currentUser, db, onTopUp, onWithdraw }) => {
    if (!show) return null;

    const [activeTab, setActiveTab] = useState('overview'); // overview, topup, withdraw
    const [amount, setAmount] = useState('');
    
    // Merge Transactions
    const tradingTxs = db.transactions.filter(t => t.buyer_id === currentUser.id || 
        db.listings.find(l => l.id === t.listing_id)?.seller_id === currentUser.id
    ).map(t => {
        const isBuyer = t.buyer_id === currentUser.id;
        return {
            id: t.id,
            type: isBuyer ? 'Purchase' : 'Sale',
            amount: t.price,
            date: t.date,
            status: t.status,
            isNegative: isBuyer
        };
    });

    const walletTxs = db.wallet_txs.filter(w => w.user_id === currentUser.id).map(w => ({
        id: w.id,
        type: w.type === 'deposit' ? 'Top Up' : 'Withdraw',
        amount: w.amount,
        date: w.date,
        status: w.status,
        isNegative: w.type === 'withdraw'
    }));

    const allTxs = [...tradingTxs, ...walletTxs].sort((a, b) => new Date(b.date) - new Date(a.date));

    const handleSubmit = () => {
        const val = parseFloat(amount);
        if (!val || val <= 0) return alert("กรุณาระบุจำนวนเงินที่ถูกต้อง");
        
        if (activeTab === 'topup') {
            onTopUp(val);
            setAmount('');
            setActiveTab('overview');
        } else if (activeTab === 'withdraw') {
            if (val > currentUser.balance) return alert("ยอดเงินไม่เพียงพอ");
            onWithdraw(val);
            setAmount('');
            setActiveTab('overview');
        }
    };

    return (
        <div className="fixed inset-0 bg-[#103930]/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
            <div className="bg-slate-50 rounded-[2rem] w-full max-w-lg h-[80vh] flex flex-col shadow-2xl overflow-hidden relative">
                {/* Header */}
                <div className="bg-[#103930] p-6 pb-12 text-white relative">
                    <button onClick={onClose} className="absolute top-6 right-6 bg-white/10 p-2 rounded-full hover:bg-white/20"><X size={20}/></button>
                    <h3 className="text-xl font-bold flex items-center gap-2"><Wallet size={24} className="text-[#34D399]" /> My Wallet</h3>
                    <div className="mt-6">
                        <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Available Balance</p>
                        <h2 className="text-4xl font-bold">{formatCurrency(currentUser.balance)}</h2>
                    </div>
                    {/* Tabs */}
                    <div className="flex gap-2 mt-6 absolute -bottom-6 w-full left-0 px-6">
                        <button onClick={() => setActiveTab('overview')} className={`flex-1 py-3 rounded-xl font-bold text-sm shadow-lg transition-all ${activeTab === 'overview' ? 'bg-white text-[#103930]' : 'bg-[#1a4f42] text-gray-300 hover:bg-[#256656]'}`}>Overview</button>
                        <button onClick={() => setActiveTab('topup')} className={`flex-1 py-3 rounded-xl font-bold text-sm shadow-lg transition-all ${activeTab === 'topup' ? 'bg-[#34D399] text-[#103930]' : 'bg-[#1a4f42] text-gray-300 hover:bg-[#256656]'}`}>Top Up</button>
                        <button onClick={() => setActiveTab('withdraw')} className={`flex-1 py-3 rounded-xl font-bold text-sm shadow-lg transition-all ${activeTab === 'withdraw' ? 'bg-orange-400 text-[#103930]' : 'bg-[#1a4f42] text-gray-300 hover:bg-[#256656]'}`}>Withdraw</button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto pt-10 px-6 pb-6">
                    {activeTab === 'overview' && (
                        <div className="space-y-4">
                            <h4 className="font-bold text-[#103930]">Transaction History</h4>
                            {allTxs.length === 0 ? <p className="text-center text-gray-400 py-10">No transactions yet.</p> : (
                                <div className="space-y-3">
                                    {allTxs.map(tx => (
                                        <div key={tx.id} className="bg-white p-4 rounded-xl border border-gray-100 flex justify-between items-center shadow-sm">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.isNegative ? 'bg-orange-50 text-orange-500' : 'bg-green-50 text-green-500'}`}>
                                                    {tx.isNegative ? <ArrowUpRight size={20} /> : <ArrowDownLeft size={20} />}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-[#103930] text-sm">{tx.type}</p>
                                                    <p className="text-xs text-gray-400">{tx.date}</p>
                                                </div>
                                            </div>
                                            <span className={`font-bold ${tx.isNegative ? 'text-orange-500' : 'text-green-500'}`}>
                                                {tx.isNegative ? '-' : '+'}{formatCurrency(tx.amount)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'topup' && (
                        <div className="space-y-6 text-center pt-4">
                            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm inline-block">
                                <QrCode size={150} className="text-[#103930]" />
                            </div>
                            <p className="text-gray-500 text-sm">Scan QR Code to Top Up via PromptPay</p>
                            <div className="space-y-2 text-left">
                                <label className="text-xs font-bold text-gray-500 ml-1">Amount</label>
                                <input 
                                    type="number" 
                                    className="w-full p-4 bg-white rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#34D399] outline-none text-xl font-bold text-[#103930]" 
                                    placeholder="0.00" 
                                    value={amount}
                                    onChange={e => setAmount(e.target.value)}
                                />
                            </div>
                            <Button onClick={handleSubmit} className="w-full py-4 text-lg">Confirm Top Up</Button>
                        </div>
                    )}

                    {activeTab === 'withdraw' && (
                        <div className="space-y-6 pt-4">
                            <div className="bg-gradient-to-r from-gray-800 to-gray-900 text-white p-6 rounded-2xl shadow-lg relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-10 -mt-10"></div>
                                <p className="text-gray-400 text-xs uppercase tracking-widest mb-4">Linked Bank Account</p>
                                <p className="text-xl font-mono tracking-widest mb-2">**** **** **** 4589</p>
                                <div className="flex justify-between items-end">
                                    <p className="text-sm text-gray-300">K-BANK</p>
                                    <CreditCard size={24} className="text-gray-400" />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-500 ml-1">Withdraw Amount</label>
                                <input 
                                    type="number" 
                                    className="w-full p-4 bg-white rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-400 outline-none text-xl font-bold text-[#103930]" 
                                    placeholder="0.00" 
                                    value={amount}
                                    onChange={e => setAmount(e.target.value)}
                                />
                            </div>
                            <Button variant="danger" onClick={handleSubmit} className="w-full py-4 text-lg bg-orange-500 text-white border-none hover:bg-orange-600">Request Withdrawal</Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const Navbar = ({ currentUser, setView, handleLogout, openAuthModal, mobileMenuOpen, setMobileMenuOpen }) => (
  <nav className="bg-[#103930]/95 backdrop-blur-md text-white px-6 py-4 flex justify-between items-center sticky top-0 z-50 border-b border-white/10 transition-all duration-300">
    <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setView('landing')}>
      <div className="bg-gradient-to-br from-[#34D399] to-[#059669] p-2 rounded-xl group-hover:rotate-12 transition-transform duration-500 shadow-lg shadow-green-500/20">
        <Leaf className="w-6 h-6 text-[#103930]" />
      </div>
      <div>
        <span className="text-xl font-bold tracking-tight block leading-none">T-CEX</span>
        <span className="font-light text-[#34D399] text-xs tracking-widest uppercase opacity-80">Thai Carbon Exchange</span>
      </div>
    </div>
    
    {/* Desktop Menu */}
    <div className="hidden md:flex items-center gap-6">
      {currentUser ? (
        <div className="flex items-center gap-4 bg-[#1a4f42] px-4 py-2 rounded-full border border-white/10">
          <span className="text-sm text-gray-200">ยินดีต้อนรับ, <span className="font-bold text-white">{currentUser.name}</span></span>
          <div className="h-4 w-px bg-white/20"></div>
          <span className="text-xs font-bold text-[#34D399] uppercase tracking-wider bg-[#34D399]/10 px-2 py-1 rounded">
              {currentUser.role}
          </span>
          <button onClick={handleLogout} className="text-gray-400 hover:text-white transition-colors ml-2">
            <LogOut size={16} />
          </button>
        </div>
      ) : (
        <div className="flex gap-4 text-sm items-center">
           <button onClick={() => setView('landing')} className="hover:text-[#34D399] transition-colors">หน้าแรก</button>
           <button className="hover:text-[#34D399] transition-colors">เกี่ยวกับเรา</button>
           <button 
              onClick={() => openAuthModal('login')}
              className="px-5 py-2 rounded-full border border-[#34D399] text-[#34D399] hover:bg-[#34D399] hover:text-[#103930] transition-all font-bold"
           >
              เข้าสู่ระบบ
           </button>
           <button 
              onClick={() => openAuthModal('register')}
              className="px-5 py-2 rounded-full bg-[#34D399] text-[#103930] hover:bg-[#2bb380] transition-all font-bold shadow-lg shadow-green-500/20"
           >
              ลงทะเบียน
           </button>
        </div>
      )}
    </div>

    {/* Mobile Menu Toggle */}
    <button className="md:hidden text-white bg-white/10 p-2 rounded-lg" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
      {mobileMenuOpen ? <X /> : <Menu />}
    </button>

    {/* Mobile Menu Dropdown */}
    {mobileMenuOpen && (
      <div className="absolute top-full left-0 w-full bg-[#103930] p-4 flex flex-col gap-2 border-t border-white/10 shadow-2xl animate-in slide-in-from-top-2">
          {!currentUser && (
             <>
               <button onClick={() => openAuthModal('login')} className="w-full text-left py-3 px-4 rounded-xl hover:bg-white/5 transition-colors flex items-center gap-3">
                  <LogIn size={18} className="text-[#34D399]" /> เข้าสู่ระบบ
               </button>
               <button onClick={() => openAuthModal('register')} className="w-full text-left py-3 px-4 rounded-xl bg-[#34D399] text-[#103930] font-bold transition-colors flex items-center gap-3">
                  <UserPlus size={18} /> ลงทะเบียนใหม่
               </button>
             </>
          )}
           {currentUser && <button onClick={handleLogout} className="w-full text-left py-3 px-4 rounded-xl bg-red-500/10 text-red-400 font-bold">ออกจากระบบ</button>}
      </div>
    )}
  </nav>
);

const AuthModal = ({ show, onClose, mode, setMode, form, setForm, loading, error, setError, onSubmit, showPass, setShowPass }) => {
  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-[#103930]/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-md p-8 animate-in zoom-in duration-300 shadow-2xl relative overflow-hidden">
          {/* Background Decor */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-[#34D399]/20 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-[#103930]/10 rounded-full blur-3xl"></div>

          <div className="relative z-10">
              <div className="flex justify-between items-center mb-6">
                  <div>
                      <h2 className="text-2xl font-bold text-[#103930]">
                          {mode === 'login' ? 'ยินดีต้อนรับกลับ' : 'สร้างบัญชีใหม่'}
                      </h2>
                      <p className="text-gray-500 text-xs mt-1">{mode === 'login' ? 'กรอกข้อมูลเพื่อเข้าใช้งาน' : 'เริ่มต้นใช้งาน T-CEX ฟรี'}</p>
                  </div>
                  <button onClick={onClose} className="bg-gray-100 p-2 rounded-full hover:bg-gray-200 transition-colors">
                      <X size={20} className="text-gray-600" />
                  </button>
              </div>

              {error && (
                  <div className="mb-4 bg-red-50 text-red-600 p-3 rounded-xl text-sm flex items-center gap-2 border border-red-100 animate-in slide-in-from-top-2">
                      <AlertTriangle size={16} /> {error}
                  </div>
              )}

              <form onSubmit={onSubmit} className="space-y-4">
                  {mode === 'register' && (
                      <div className="space-y-1">
                          <label className="text-xs font-bold text-gray-500 ml-1">ชื่อ-นามสกุล หรือ ชื่อบริษัท</label>
                          <div className="relative group">
                              <User className="absolute left-3 top-3.5 text-gray-400 group-focus-within:text-[#34D399] transition-colors" size={18} />
                              <input 
                                  type="text" 
                                  required
                                  className="w-full pl-10 pr-4 py-3 bg-gray-50 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#34D399] outline-none transition-all"
                                  placeholder="สมชาย ใจดี"
                                  value={form.name}
                                  onChange={(e) => setForm({...form, name: e.target.value})}
                              />
                          </div>
                      </div>
                  )}

                  <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-500 ml-1">อีเมล</label>
                      <div className="relative group">
                          <Mail className="absolute left-3 top-3.5 text-gray-400 group-focus-within:text-[#34D399] transition-colors" size={18} />
                          <input 
                              type="email" 
                              required
                              className="w-full pl-10 pr-4 py-3 bg-gray-50 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#34D399] outline-none transition-all"
                              placeholder="name@example.com"
                              value={form.email}
                              onChange={(e) => setForm({...form, email: e.target.value})}
                          />
                      </div>
                  </div>

                  <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-500 ml-1">รหัสผ่าน</label>
                      <div className="relative group">
                          <Lock className="absolute left-3 top-3.5 text-gray-400 group-focus-within:text-[#34D399] transition-colors" size={18} />
                          <input 
                              type={showPass ? "text" : "password"}
                              required
                              className="w-full pl-10 pr-10 py-3 bg-gray-50 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#34D399] outline-none transition-all"
                              placeholder="••••••••"
                              value={form.password}
                              onChange={(e) => setForm({...form, password: e.target.value})}
                          />
                          <button 
                              type="button"
                              onClick={() => setShowPass(!showPass)}
                              className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600 focus:outline-none"
                          >
                              {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                      </div>
                      {mode === 'register' && <p className="text-[10px] text-gray-400 ml-1">*ขั้นต่ำ 6 ตัวอักษร</p>}
                  </div>

                  {mode === 'register' && (
                      <div className="space-y-1">
                          <label className="text-xs font-bold text-gray-500 ml-1">ประเภทบัญชี</label>
                          <div className="flex gap-2">
                              <button
                                  type="button"
                                  onClick={() => setForm({...form, role: 'farmer'})}
                                  className={`flex-1 py-3 rounded-xl border font-bold text-sm transition-all flex items-center justify-center gap-2 ${form.role === 'farmer' ? 'bg-[#103930] text-white border-[#103930] shadow-md' : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'}`}
                              >
                                  <TreePine size={16} /> เกษตรกร
                              </button>
                              <button
                                  type="button"
                                  onClick={() => setForm({...form, role: 'buyer'})}
                                  className={`flex-1 py-3 rounded-xl border font-bold text-sm transition-all flex items-center justify-center gap-2 ${form.role === 'buyer' ? 'bg-[#103930] text-white border-[#103930] shadow-md' : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'}`}
                              >
                                  <ShoppingCart size={16} /> ผู้ซื้อ
                              </button>
                          </div>
                      </div>
                  )}
                  
                  {mode === 'login' && (
                       <div className="flex justify-end">
                          <button type="button" className="text-xs text-[#34D399] font-bold hover:underline" onClick={() => alert('Feature นี้กำลังพัฒนา (Mock)')}>ลืมรหัสผ่าน?</button>
                       </div>
                  )}

                  <Button variant="primary" className="w-full py-4 mt-4 text-lg" disabled={loading}>
                      {loading ? (
                          <><Loader2 className="animate-spin" size={20} /> กำลังตรวจสอบ...</>
                      ) : (
                          mode === 'login' ? 'เข้าสู่ระบบ' : 'ลงทะเบียน'
                      )}
                  </Button>
              </form>

              <div className="mt-6 text-center text-sm text-gray-500">
                  {mode === 'login' ? (
                      <p>ยังไม่มีบัญชี? <button onClick={() => {setMode('register'); setError('');}} className="text-[#34D399] font-bold hover:underline">ลงทะเบียนฟรี</button></p>
                  ) : (
                      <p>มีบัญชีแล้ว? <button onClick={() => {setMode('login'); setError('');}} className="text-[#34D399] font-bold hover:underline">เข้าสู่ระบบ</button></p>
                  )}
              </div>

              {mode === 'login' && !loading && (
                  <div className="mt-6 pt-6 border-t border-gray-100 text-[10px] text-center text-gray-400">
                      <p className="font-bold mb-1 uppercase tracking-wider">Demo Quick Login:</p>
                      <div className="flex justify-center gap-3 mt-2">
                           <button onClick={() => setForm({email:'farmer@tcex.com', password:'123', role:'farmer'})} className="bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded">Farmer</button>
                           <button onClick={() => setForm({email:'buyer@tcex.com', password:'123', role:'buyer'})} className="bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded">Buyer</button>
                           <button onClick={() => setForm({email:'admin@tcex.com', password:'123', role:'admin'})} className="bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded">Admin</button>
                      </div>
                  </div>
              )}
          </div>
      </div>
    </div>
  );
};

const LandingPage = ({ openAuthModal }) => (
  <div className="min-h-screen bg-slate-50 font-sans selection:bg-[#34D399] selection:text-[#103930]">
    {/* Hero Section */}
    <header className="relative bg-[#103930] text-white overflow-hidden pb-32 pt-20 px-6 rounded-b-[3rem] shadow-2xl shadow-[#103930]/30">
       {/* Abstract BG Pattern */}
       <div className="absolute top-0 right-0 w-full h-full opacity-20 pointer-events-none">
          <div className="absolute top-10 right-10 w-96 h-96 bg-[#34D399] rounded-full filter blur-[100px] animate-pulse"></div>
          <div className="absolute bottom-10 left-10 w-72 h-72 bg-[#059669] rounded-full filter blur-[80px]"></div>
       </div>

      <div className="max-w-7xl mx-auto relative z-10 flex flex-col md:flex-row items-center gap-16">
        <div className="flex-1 space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full text-[#34D399] text-sm font-medium border border-[#34D399]/30 shadow-lg shadow-black/10">
            <span className="w-2 h-2 bg-[#34D399] rounded-full animate-ping"></span>
            Platform อันดับ 1 ของไทย
          </div>
          <h1 className="text-5xl md:text-7xl font-bold leading-tight tracking-tight">
            เปลี่ยนพื้นที่สีเขียว <br/>
            ให้เป็น <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#34D399] to-[#10B981]">รายได้ที่ยั่งยืน</span>
          </h1>
          <p className="text-gray-300 text-xl max-w-lg leading-relaxed">
            ตลาดซื้อขายคาร์บอนเครดิตที่โปร่งใสที่สุด เชื่อมต่อเกษตรกรรายย่อยกับภาคธุรกิจระดับโลก ด้วยมาตรฐาน T-VER และเทคโนโลยี Blockchain
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <Button onClick={() => openAuthModal('register', 'farmer')} className="text-lg px-8 py-4">
              <TreePine size={24} />
              สำหรับเกษตรกร
              <ArrowRight size={20} />
            </Button>
            <Button variant="secondary" onClick={() => openAuthModal('register', 'buyer')} className="bg-transparent border-white/20 text-white hover:bg-white/10 text-lg px-8 py-4">
              <User size={24} />
              สำหรับผู้ซื้อ (องค์กร)
            </Button>
          </div>
        </div>
        
        <div className="flex-1 hidden md:block relative animate-in fade-in slide-in-from-right-10 duration-1000">
           <div className="relative z-10 bg-white/5 backdrop-blur-xl border border-white/20 p-8 rounded-3xl shadow-2xl rotate-3 hover:rotate-0 transition-transform duration-500">
              {/* Mock Card UI */}
              <div className="flex justify-between items-center mb-8">
                <div>
                  <p className="text-gray-400 text-sm font-medium uppercase tracking-wider">Market Price</p>
                  <h3 className="text-4xl font-bold text-white mt-1">฿250.00 <span className="text-lg font-normal text-gray-400">/ Ton</span></h3>
                </div>
                <div className="text-[#34D399] flex items-center gap-1 bg-[#34D399]/10 px-3 py-1.5 rounded-lg border border-[#34D399]/20">
                   <TrendingUp size={20} /> <span className="font-bold">+5.2%</span>
                </div>
              </div>
              <div className="h-40 bg-gradient-to-b from-[#103930]/50 to-transparent rounded-2xl flex items-end p-2 gap-3 border border-white/5">
                 {[40, 60, 45, 70, 65, 80, 75, 85, 90, 60, 75, 80].map((h, i) => (
                   <div key={i} style={{height: `${h}%`}} className="flex-1 bg-gradient-to-t from-[#34D399] to-[#34D399]/20 rounded-t-sm hover:opacity-100 opacity-80 transition-all duration-300"></div>
                 ))}
              </div>
              <div className="mt-6 flex items-center gap-4 text-sm text-gray-400">
                  <div className="flex -space-x-2">
                      {[1,2,3,4].map(i => <div key={i} className="w-8 h-8 rounded-full bg-gray-700 border-2 border-[#103930]"></div>)}
                  </div>
                  <p>+1,204 transactions today</p>
              </div>
           </div>
        </div>
      </div>
    </header>

    {/* Trust Section */}
    <section className="py-12 bg-white -mt-10 mx-6 rounded-2xl shadow-xl relative z-20 max-w-6xl md:mx-auto border border-gray-100">
      <div className="px-6 text-center">
         <p className="text-gray-400 text-xs font-bold mb-8 uppercase tracking-widest">Trusted by Industry Leaders</p>
         <div className="flex flex-wrap justify-center items-center gap-8 md:gap-20 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
            {['T-VER', 'ONEP', 'GreenTech', 'BlockChain'].map((logo, i) => (
                <div key={i} className="font-bold text-2xl flex items-center gap-2 text-[#103930]"><div className="w-8 h-8 bg-[#103930] rounded-lg"></div> {logo}</div>
            ))}
         </div>
      </div>
    </section>

    {/* How it Works */}
    <section className="py-24 px-6 bg-slate-50">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-[#103930] mb-4">ขั้นตอนง่ายๆ สู่ Carbon Neutrality</h2>
          <p className="text-gray-500 max-w-2xl mx-auto text-lg">เราออกแบบระบบให้ใช้งานง่ายที่สุด เพื่อให้ทุกคนสามารถเข้าถึงตลาดคาร์บอนเครดิตได้โดยไม่ต้องมีความรู้ด้านเทคนิค</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            { 
              icon: <MapPin className="w-8 h-8 text-[#34D399]" />, 
              title: "1. ลงทะเบียนแปลง", 
              desc: "ระบุพิกัดพื้นที่และถ่ายรูปต้นไม้ผ่านมือถือ ระบบจะใช้ดาวเทียมตรวจสอบเบื้องต้นให้ทันที" 
            },
            { 
              icon: <ShieldCheck className="w-8 h-8 text-[#34D399]" />, 
              title: "2. ตรวจสอบ & แปลงค่า", 
              desc: "ผู้เชี่ยวชาญตรวจสอบความถูกต้อง และคำนวณปริมาณคาร์บอนเพื่อแปลงเป็น Digital Credits" 
            },
            { 
              icon: <Wallet className="w-8 h-8 text-[#34D399]" />, 
              title: "3. ขายและรับรายได้", 
              desc: "วางขายใน Marketplace เมื่อผู้ซื้อทำการ Retire เครดิต เงินจะโอนเข้าบัญชีคุณทันที" 
            }
          ].map((step, idx) => (
            <Card key={idx} className="p-8 hover:-translate-y-2 group">
              <div className="bg-[#E0F2FE] w-16 h-16 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-[#34D399] group-hover:text-white transition-colors duration-300">
                {step.icon}
              </div>
              <h3 className="text-xl font-bold text-[#103930] mb-3">{step.title}</h3>
              <p className="text-gray-500 leading-relaxed">{step.desc}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  </div>
);

const FarmerDashboard = ({ currentUser, db, addProject, createListing, toggleWallet }) => {
  const [tab, setTab] = useState('projects'); // projects, history, estimation
  const myProjects = db.projects.filter(p => p.owner_id === currentUser.id);
  
  // ... input states ...
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectArea, setNewProjectArea] = useState('');
  const [newProjectType, setNewProjectType] = useState('ป่าเศรษฐกิจ');
  const [newProjectLat, setNewProjectLat] = useState('');
  const [newProjectLng, setNewProjectLng] = useState('');
  const [newProjectImage, setNewProjectImage] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const fileInputRef = useRef(null);

  // Estimation State
  const [selectedProjectForEst, setSelectedProjectForEst] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanStep, setScanStep] = useState(0); 
  const [analysisResult, setAnalysisResult] = useState(null);

  const myHistory = db.transactions.filter(t => {
      const listing = db.listings.find(l => l.id === t.listing_id);
      return listing && listing.seller_id === currentUser.id;
  });

  const runAIEstimation = () => {
      if (!selectedProjectForEst) return alert("กรุณาเลือกแปลงเกษตร");
      setIsAnalyzing(true);
      setAnalysisResult(null);
      setScanStep(1);
      const steps = [{ time: 1000, step: 2 }, { time: 3000, step: 3 }, { time: 5000, step: 4 }, { time: 6500, step: 0, done: true }];
      steps.forEach(({ time, step, done }) => {
          setTimeout(() => {
              if (done) {
                  const project = myProjects.find(p => p.id === selectedProjectForEst);
                  const baseCarbon = project.area * (project.type === 'ป่าชุมชน' ? 2.5 : 2.0);
                  const ndvi = 0.65 + (Math.random() * 0.25);
                  const estCarbon = Math.floor(baseCarbon * ndvi * 1.2); 
                  const estPrice = project.type === 'ป่าชุมชน' ? 300 : 250;
                  setAnalysisResult({ carbon: estCarbon, price: estPrice, total: estCarbon * estPrice, ndvi: ndvi.toFixed(2), confidence: Math.floor(88 + (Math.random() * 10)) });
                  setIsAnalyzing(false);
                  setScanStep(0);
              } else { setScanStep(step); }
          }, time);
      });
  };
  
  const handleImageUpload = (e) => {
      const file = e.target.files[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => setNewProjectImage(reader.result);
          reader.readAsDataURL(file);
      }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Header Section with Wallet */}
      <div className="bg-[#103930] text-white p-8 rounded-b-[2.5rem] shadow-2xl relative overflow-hidden pb-16">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-6">
              <div>
                  <h1 className="text-3xl font-bold mb-1">สวัสดี, {currentUser.name}</h1>
                  <p className="text-[#34D399] text-sm flex items-center gap-1"><CheckCircle2 size={14}/> ยืนยันตัวตนแล้ว | ID: {currentUser.id}</p>
              </div>
          </div>
          
          {/* Wallet Card */}
          <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-lg border border-white/10 p-6 rounded-3xl shadow-xl">
            <div className="flex justify-between items-start mb-8">
                <div>
                  <p className="text-gray-300 text-xs font-semibold uppercase tracking-wider mb-2">Total Balance</p>
                  <h2 className="text-4xl font-bold tracking-tight">{formatCurrency(currentUser.balance)}</h2>
                </div>
                <div className="bg-[#34D399]/20 p-3 rounded-2xl text-[#34D399]">
                   <Wallet size={24} />
                </div>
            </div>
            <div className="flex gap-3">
               <button onClick={toggleWallet} className="flex-1 bg-[#34D399] text-[#103930] py-3 rounded-xl font-bold text-sm hover:bg-[#2cb583] transition-colors flex items-center justify-center gap-2 shadow-lg shadow-green-500/20">
                  <Banknote size={18} /> ถอนเงิน
               </button>
               <button onClick={toggleWallet} className="flex-1 bg-white/10 text-white py-3 rounded-xl font-bold text-sm hover:bg-white/20 transition-colors flex items-center justify-center gap-2">
                  <History size={18} /> ประวัติ
               </button>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Menu Tabs */}
      <div className="px-6 -mt-10 relative z-20">
         <div className="bg-white p-2 rounded-2xl shadow-xl shadow-gray-200/50 flex justify-between">
             {['projects', 'estimation', 'history'].map(t => (
                 <button 
                  key={t}
                  onClick={() => { setTab(t); if(t==='projects') setShowAddModal(true); }}
                  className={`flex-1 py-3 rounded-xl font-bold flex flex-col items-center gap-1 transition-all duration-300 ${tab === t ? 'bg-[#103930] text-white shadow-lg' : 'text-gray-400 hover:bg-gray-50'}`}
                 >
                   {t === 'projects' && <TreePine size={20} />}
                   {t === 'estimation' && <Satellite size={20} />}
                   {t === 'history' && <FileText size={20} />}
                   <span className="text-[10px] uppercase tracking-wide">{t === 'projects' ? 'My Farm' : t}</span>
                 </button>
             ))}
         </div>
      </div>

      <div className="px-6 mt-6 animate-in slide-in-from-bottom-5 duration-500">
          {tab === 'projects' && (
              <>
              <div className="flex justify-between items-end mb-4">
                  <h3 className="font-bold text-[#103930] text-xl">แปลงเกษตร ({myProjects.length})</h3>
                  <span className="text-xs text-gray-400">ปัดซ้ายเพื่อแก้ไข</span>
              </div>
              <div className="space-y-4">
                  {myProjects.map(p => (
                  <Card key={p.id} className="p-4 flex gap-4 overflow-hidden relative group">
                      <div className="w-24 h-24 rounded-xl overflow-hidden shadow-sm flex-shrink-0">
                          <img src={p.image} alt={p.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start">
                              <h4 className="font-bold text-[#103930] truncate pr-2">{p.name}</h4>
                              {p.status === 'verified' ? (
                                  <span className="flex-shrink-0 text-[10px] bg-green-100 text-green-700 px-2 py-1 rounded-full font-bold flex items-center gap-1"><CheckCircle2 size={10} /> Verified</span>
                              ) : (
                                  <span className="flex-shrink-0 text-[10px] bg-orange-100 text-orange-600 px-2 py-1 rounded-full font-bold">รอตรวจสอบ</span>
                              )}
                          </div>
                          <p className="text-gray-500 text-xs mt-1 flex items-center gap-1"><MapPin size={10} /> {p.location} • {p.area} ไร่</p>
                          
                          <div className="mt-4 flex justify-between items-center">
                              <div>
                                  <p className="text-[10px] text-gray-400 uppercase tracking-wide">Est. Carbon</p>
                                  <p className="font-bold text-[#34D399]">{p.estimated_carbon} <span className="text-xs font-normal text-gray-500">tCO2e/yr</span></p>
                              </div>
                              {p.status === 'verified' && (
                                  <button onClick={() => { 
                                      const input = prompt("ระบุจำนวน (ตัน):", p.estimated_carbon);
                                      if (input) createListing(p.id, input, 250); 
                                  }} className="bg-[#103930] text-white text-xs px-4 py-2 rounded-lg font-bold hover:bg-[#1a4f42] active:scale-95 transition-all">ขายเครดิต</button>
                              )}
                          </div>
                      </div>
                  </Card>
                  ))}
              </div>
              </>
          )}

          {tab === 'estimation' && (
              <div className="space-y-6">
                  <div className="bg-gradient-to-br from-[#103930] to-[#064e3b] p-6 rounded-3xl text-white relative overflow-hidden shadow-2xl shadow-green-900/20">
                      <div className="absolute top-0 right-0 w-40 h-40 bg-[#34D399] rounded-full filter blur-[60px] opacity-20"></div>
                      <div className="relative z-10">
                          <div className="flex items-center gap-2 mb-4">
                              <div className="bg-white/10 p-2 rounded-lg"><Sparkles className="text-[#34D399]" size={20} /></div>
                              <h3 className="font-bold text-xl">AI Smart Estimation</h3>
                          </div>
                          <p className="text-sm text-gray-300 mb-6 font-light">ใช้ระบบดาวเทียม Sentinel-2 วิเคราะห์ดัชนีพืชพรรณ (NDVI) เพื่อประเมินคาร์บอนแม่นยำ 95%</p>
                          
                          <div className="space-y-4">
                              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-1 border border-white/10">
                                  <select className="w-full bg-transparent text-white p-3 font-bold outline-none cursor-pointer" value={selectedProjectForEst} onChange={(e) => { setSelectedProjectForEst(e.target.value); setAnalysisResult(null); }}>
                                      <option value="" className="text-gray-800">เลือกแปลงเกษตร...</option>
                                      {myProjects.map(p => <option key={p.id} value={p.id} className="text-gray-800">{p.name}</option>)}
                                  </select>
                              </div>
                              {!isAnalyzing && !analysisResult && (
                                  <Button onClick={runAIEstimation} disabled={!selectedProjectForEst} variant="primary" className="w-full justify-center">
                                      <Satellite size={20} /> เริ่มสแกนพื้นที่
                                  </Button>
                              )}
                          </div>
                      </div>
                  </div>

                  {isAnalyzing && (
                      <Card className="p-6 text-center animate-pulse">
                          <div className="w-20 h-20 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                              <Loader2 className="animate-spin text-[#34D399]" size={40} />
                          </div>
                          <h4 className="font-bold text-lg text-[#103930] mb-2">
                              {scanStep === 1 ? 'Locating...' : scanStep === 2 ? 'Connecting Satellite...' : scanStep === 3 ? 'Analyzing NDVI...' : 'Calculating...'}
                          </h4>
                          <p className="text-sm text-gray-400">ระบบกำลังประมวลผลข้อมูลจากดาวเทียม</p>
                      </Card>
                  )}

                  {analysisResult && (
                       <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden animate-in zoom-in duration-300">
                          <div className="bg-[#E0F2FE] p-4 flex justify-between items-center border-b border-[#34D399]/10">
                              <span className="text-[#065f46] font-bold flex items-center gap-2 text-sm"><CheckCircle2 size={16} /> Analysis Complete</span>
                              <span className="text-[10px] bg-white px-2 py-1 rounded-full text-[#065f46] font-bold shadow-sm">Confidence: {analysisResult.confidence}%</span>
                          </div>
                          <div className="p-6">
                              <div className="flex items-center gap-4 mb-6">
                                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#34D399] to-[#059669] flex items-center justify-center text-white shadow-lg shadow-green-500/30">
                                      <Leaf size={32} />
                                  </div>
                                  <div>
                                      <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">NDVI Index</p>
                                      <h3 className="text-3xl font-bold text-[#103930]">{analysisResult.ndvi}</h3>
                                  </div>
                              </div>
                              <div className="grid grid-cols-2 gap-4 mb-6">
                                  <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                                      <p className="text-xs text-gray-400 mb-1">Carbon</p>
                                      <p className="text-xl font-bold text-[#103930]">{analysisResult.carbon} <span className="text-xs text-gray-400 font-normal">tons</span></p>
                                  </div>
                                  <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                                      <p className="text-xs text-gray-400 mb-1">Est. Price</p>
                                      <p className="text-xl font-bold text-[#103930]">{analysisResult.price} <span className="text-xs text-gray-400 font-normal">THB</span></p>
                                  </div>
                              </div>
                              <div className="bg-[#103930] text-white p-5 rounded-2xl text-center shadow-lg shadow-gray-900/10">
                                  <p className="text-gray-400 text-xs uppercase tracking-widest mb-1">Total Valuation</p>
                                  <p className="text-3xl font-bold text-[#34D399]">{formatCurrency(analysisResult.total)}</p>
                              </div>
                          </div>
                      </div>
                  )}
              </div>
          )}

          {tab === 'history' && (
              <div className="space-y-4">
                  {myHistory.length === 0 ? <div className="text-center py-10 text-gray-400">ยังไม่มีประวัติการขาย</div> : 
                   myHistory.map(h => (
                      <Card key={h.id} className="p-4 flex justify-between items-center">
                          <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                                  <CheckCircle2 size={20} />
                              </div>
                              <div>
                                  <p className="font-bold text-[#103930]">Sold {h.amount} Tons</p>
                                  <p className="text-xs text-gray-500">{h.date}</p>
                              </div>
                          </div>
                          <span className="font-bold text-[#34D399]">+{formatCurrency(h.price)}</span>
                      </Card>
                  ))}
              </div>
          )}
      </div>

      {/* Improved Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-[#103930]/40 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white rounded-t-[2rem] sm:rounded-3xl w-full max-w-sm p-8 animate-in slide-in-from-bottom-10 duration-300 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-[#103930]">ลงทะเบียนแปลง</h3>
              <button onClick={() => setShowAddModal(false)} className="bg-gray-100 p-2 rounded-full hover:bg-gray-200 transition-colors"><X size={20} /></button>
            </div>
            
            <div className="space-y-4">
                <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 ml-1">ชื่อแปลง</label>
                    <input type="text" placeholder="เช่น สวนยางท้ายหมู่บ้าน" className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#34D399] outline-none transition-all" value={newProjectName} onChange={e => setNewProjectName(e.target.value)} />
                </div>
                <div className="flex gap-4">
                    <div className="flex-1 space-y-1">
                      <label className="text-xs font-bold text-gray-500 ml-1">ขนาด (ไร่)</label>
                      <input type="number" className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 outline-none" value={newProjectArea} onChange={e => setNewProjectArea(e.target.value)} />
                    </div>
                    <div className="flex-1 space-y-1">
                      <label className="text-xs font-bold text-gray-500 ml-1">ประเภท</label>
                      <select className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 outline-none" value={newProjectType} onChange={e => setNewProjectType(e.target.value)}>
                          <option>ป่าเศรษฐกิจ</option>
                          <option>สวนยางพารา</option>
                      </select>
                    </div>
                </div>
                
                <div className="flex gap-4">
                  <input type="number" placeholder="Lat" className="w-1/2 p-4 bg-gray-50 rounded-xl border border-gray-200 outline-none text-sm" value={newProjectLat} onChange={e => setNewProjectLat(e.target.value)} />
                  <input type="number" placeholder="Lng" className="w-1/2 p-4 bg-gray-50 rounded-xl border border-gray-200 outline-none text-sm" value={newProjectLng} onChange={e => setNewProjectLng(e.target.value)} />
                </div>

                <div className="w-full h-32 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-100 hover:border-[#34D399] transition-all relative overflow-hidden group" onClick={() => fileInputRef.current.click()}>
                  {newProjectImage ? (
                      <img src={newProjectImage} className="w-full h-full object-cover" />
                  ) : (
                      <>
                          <Camera size={32} className="mb-2 text-gray-300 group-hover:text-[#34D399] transition-colors" />
                          <span className="text-xs font-bold">แตะเพื่อถ่ายรูป</span>
                      </>
                  )}
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                </div>

                <Button onClick={() => {
                      addProject({ 
                      name: newProjectName || 'แปลงใหม่', 
                      area: newProjectArea || 10, 
                      type: newProjectType,
                      lat: newProjectLat,
                      lng: newProjectLng,
                      location: (newProjectLat && newProjectLng) ? `${newProjectLat}, ${newProjectLng}` : 'ระบุพิกัดแล้ว', 
                      image: newProjectImage || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=800',
                      estimated_carbon: (newProjectArea || 10) * 2 
                      });
                      setShowAddModal(false);
                  }} 
                  variant="primary" 
                  className="w-full py-4 text-lg mt-4"
                 >
                  บันทึกข้อมูล
                </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const BuyerDashboard = ({ currentUser, db, buyCredit, toggleWallet }) => {
  const [subView, setSubView] = useState('marketplace'); 
  const activeListings = db.listings.filter(l => l.status === 'active');

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      {/* Modern Sidebar */}
      <aside className="w-72 bg-white border-r border-gray-100 hidden md:flex flex-col p-6 shadow-sm z-10">
         <div className="mb-10 flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#34D399] to-[#059669] rounded-xl flex items-center justify-center text-[#103930] shadow-lg shadow-green-500/20">
                <Leaf size={20} />
            </div>
            <div>
                <h2 className="text-xl font-bold text-[#103930] tracking-tight">T-CEX</h2>
                <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Enterprise</p>
            </div>
         </div>
         
         <nav className="space-y-1 flex-1">
            {[
                { id: 'marketplace', icon: ShoppingCart, label: 'Marketplace' },
                { id: 'certificates', icon: FileText, label: 'My Certificates' },
                { id: 'wallet', icon: Wallet, label: 'My Wallet' },
                { id: 'reports', icon: BarChart3, label: 'Impact Reports' }
            ].map(item => (
                <button 
                  key={item.id}
                  onClick={() => item.id === 'wallet' ? toggleWallet() : setSubView(item.id)} 
                  className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl font-bold text-sm transition-all duration-300 ${subView === item.id && item.id !== 'wallet' ? 'bg-[#103930] text-white shadow-lg shadow-[#103930]/20' : 'text-gray-500 hover:bg-gray-50 hover:text-[#103930]'}`}
                >
                   <item.icon size={20} className={subView === item.id && item.id !== 'wallet' ? 'text-[#34D399]' : ''} /> {item.label}
                </button>
            ))}
         </nav>
         
         <div className="bg-[#E0F2FE] p-4 rounded-2xl mt-auto">
             <div className="flex items-center gap-3 mb-2">
                 <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-blue-500 font-bold text-xs">GF</div>
                 <div>
                     <p className="text-xs font-bold text-blue-900">Green Factory</p>
                     <p className="text-[10px] text-blue-700">Enterprise Plan</p>
                 </div>
             </div>
             <div className="h-1 bg-blue-200 rounded-full overflow-hidden">
                 <div className="h-full w-2/3 bg-blue-500"></div>
             </div>
             <p className="text-[10px] text-blue-700 mt-2 text-right">Credit Usage: 65%</p>
         </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">
         <header className="flex justify-between items-center mb-8">
            <div>
               <h1 className="text-3xl font-bold text-[#103930]">
                   {subView === 'marketplace' ? 'Marketplace' : subView === 'certificates' ? 'Certificates' : 'Reports'}
               </h1>
               <p className="text-gray-500 mt-1">Manage your carbon offsets and sustainability goals.</p>
            </div>
            <div className="flex gap-4">
                 <Button variant="secondary" onClick={toggleWallet} className="gap-2">
                    <Wallet size={18} className="text-[#34D399]" /> {formatCurrency(currentUser.balance)}
                </Button>
                <Button variant="secondary" className="gap-2">
                    <User size={18} /> Profile
                </Button>
            </div>
         </header>

         {subView === 'marketplace' && (
             <div className="space-y-8 animate-in fade-in duration-500">
                  {/* Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {[
                          { label: 'Available Supply', value: '1,250', unit: 'Tons', icon: Leaf, color: 'text-green-600', bg: 'bg-green-100' },
                          { label: 'Market Index', value: '250', unit: 'THB', icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-100' },
                          { label: 'Verified Projects', value: '42', unit: 'Active', icon: ShieldCheck, color: 'text-purple-600', bg: 'bg-purple-100' }
                      ].map((stat, i) => (
                          <Card key={i} className="p-6 flex items-center gap-5 border-0 shadow-lg shadow-gray-200/50">
                              <div className={`w-14 h-14 rounded-2xl ${stat.bg} ${stat.color} flex items-center justify-center`}>
                                  <stat.icon size={28} />
                              </div>
                              <div>
                                  <p className="text-gray-400 text-xs font-bold uppercase tracking-wide">{stat.label}</p>
                                  <h3 className="text-3xl font-bold text-[#103930]">{stat.value} <span className="text-sm text-gray-400 font-normal">{stat.unit}</span></h3>
                              </div>
                          </Card>
                      ))}
                  </div>

                  {/* Table Card */}
                  <Card className="border-0 shadow-xl shadow-gray-200/40 overflow-hidden">
                      <div className="p-6 border-b border-gray-100 flex gap-4">
                          <div className="relative flex-1">
                              <Search className="absolute left-3 top-3.5 text-gray-400" size={18} />
                              <input type="text" placeholder="Search projects..." className="w-full pl-10 pr-4 py-3 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-[#34D399] transition-all" />
                          </div>
                          <div className="flex gap-2">
                              <button className="px-4 py-3 bg-gray-50 rounded-xl text-gray-600 font-bold text-sm hover:bg-gray-100">Filter</button>
                              <button className="px-4 py-3 bg-gray-50 rounded-xl text-gray-600 font-bold text-sm hover:bg-gray-100">Sort</button>
                          </div>
                      </div>
                      <table className="w-full text-left">
                          <thead className="bg-gray-50/50 text-gray-500 text-xs uppercase tracking-wider">
                              <tr>
                                  <th className="p-6 font-bold">Project Name</th>
                                  <th className="p-6 font-bold">Standard</th>
                                  <th className="p-6 font-bold text-right">Available</th>
                                  <th className="p-6 font-bold text-right">Price</th>
                                  <th className="p-6 font-bold text-center">Action</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                              {activeListings.map(l => {
                                  const p = db.projects.find(proj => proj.id === l.project_id);
                                  return (
                                      <tr key={l.id} className="hover:bg-gray-50 transition-colors group">
                                          <td className="p-6">
                                              <div className="flex items-center gap-4">
                                                  <img src={p.image} className="w-12 h-12 rounded-xl object-cover shadow-sm group-hover:scale-105 transition-transform" />
                                                  <div>
                                                      <p className="font-bold text-[#103930]">{p.name}</p>
                                                      <p className="text-xs text-gray-400">{p.location}</p>
                                                  </div>
                                              </div>
                                          </td>
                                          <td className="p-6"><span className="px-3 py-1 bg-gray-100 text-gray-600 text-xs font-bold rounded-full">T-VER</span></td>
                                          <td className="p-6 text-right font-mono font-medium text-gray-600">{l.remaining} t</td>
                                          <td className="p-6 text-right font-bold text-[#103930]">{formatCurrency(l.price)}</td>
                                          <td className="p-6 text-center">
                                              <Button onClick={() => buyCredit(l.id, 1)} variant="primary" className="py-2 px-4 text-sm w-full">Buy</Button>
                                          </td>
                                      </tr>
                                  );
                              })}
                          </tbody>
                      </table>
                  </Card>
             </div>
         )}

         {subView === 'certificates' && (
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-5">
                 {db.certificates.filter(c => c.owner_id === currentUser.id).map(cert => (
                     <div key={cert.id} className="bg-[#103930] rounded-3xl p-8 relative overflow-hidden text-white shadow-2xl shadow-green-900/30 group hover:-translate-y-1 transition-transform duration-300">
                         <div className="relative z-10">
                             <div className="flex justify-between items-start mb-8">
                                 <Leaf className="text-[#34D399]" size={32} />
                                 <span className="text-[#34D399] font-mono text-xs opacity-80 border border-[#34D399]/30 px-2 py-1 rounded">VERIFIED</span>
                             </div>
                             <p className="text-gray-400 text-xs font-bold tracking-widest uppercase mb-2">Retired Volume</p>
                             <h3 className="text-5xl font-bold mb-6">{cert.amount} <span className="text-lg font-normal text-gray-400">tCO2e</span></h3>
                             <div className="space-y-1 border-t border-white/10 pt-4">
                                 <p className="text-xs text-gray-400 flex justify-between"><span>Serial:</span> <span className="font-mono text-white">{cert.serial}</span></p>
                                 <p className="text-xs text-gray-400 flex justify-between"><span>Date:</span> <span className="text-white">{new Date(cert.retired_at).toLocaleDateString()}</span></p>
                             </div>
                         </div>
                         <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-[#34D399] rounded-full filter blur-[80px] opacity-20 group-hover:opacity-30 transition-opacity"></div>
                     </div>
                 ))}
             </div>
         )}
      </main>
    </div>
  );
};

const AdminDashboard = ({ db, verifyProject, requestInfoProject }) => (
  <div className="p-8 bg-slate-50 min-h-screen font-sans">
      <div className="max-w-5xl mx-auto">
          <h1 className="text-3xl font-bold mb-8 text-[#103930] flex items-center gap-3"><ShieldCheck className="text-[#34D399]"/> Admin Portal</h1>
          <div className="space-y-6">
              <Card className="p-8">
                  <h2 className="text-xl font-bold mb-6 flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-orange-500"></div> Pending Verification</h2>
                  <div className="space-y-4">
                      {db.projects.filter(p => p.status === 'pending').map(p => (
                          <div key={p.id} className="p-4 rounded-2xl border border-gray-100 bg-white shadow-sm flex items-center gap-6 hover:shadow-md transition-shadow">
                              <img src={p.image} className="w-20 h-20 rounded-xl object-cover" />
                              <div className="flex-1">
                                  <h3 className="font-bold text-lg text-[#103930]">{p.name}</h3>
                                  <p className="text-sm text-gray-500">{p.location} • {p.area} ไร่</p>
                                  <div className="flex gap-2 mt-2">
                                      <span className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded font-bold border border-green-100">Satellite: Pass</span>
                                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded font-bold">Docs: Reviewing</span>
                                  </div>
                              </div>
                              <div className="flex gap-3">
                                  <Button variant="secondary" onClick={() => requestInfoProject(p.id)} className="text-sm">Reject</Button>
                                  <Button variant="dark" onClick={() => verifyProject(p.id)} className="text-sm">Approve</Button>
                              </div>
                          </div>
                      ))}
                  </div>
              </Card>
          </div>
      </div>
  </div>
);

// --- Main App Component ---
const App = () => {
  const [view, setView] = useState('landing'); // landing, farmer, buyer, admin
  const [currentUser, setCurrentUser] = useState(null);
  const [db, setDb] = useState(INITIAL_DB);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Auth State
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'register'
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '', role: 'farmer' });
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Wallet State
  const [showWallet, setShowWallet] = useState(false);

  // Actions
  const handleAuthSubmit = (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    // Simulate Network Delay for realism
    setTimeout(() => {
        if (authMode === 'login') {
            const user = db.users.find(u => u.email === authForm.email && u.password === authForm.password);
            if (user) {
                setCurrentUser(user);
                setView(user.role);
                setShowAuthModal(false);
                setAuthForm({ name: '', email: '', password: '', role: 'farmer' }); // Reset form
                setAuthError('');
            } else {
                setAuthError("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
            }
        } else {
            // Register Validation
            if (!authForm.name || !authForm.email || !authForm.password) {
                setAuthError("กรุณากรอกข้อมูลให้ครบถ้วน");
                setAuthLoading(false);
                return;
            }
            if (authForm.password.length < 6) {
                setAuthError("รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร");
                setAuthLoading(false);
                return;
            }
            // Check Duplicate Email
            if (db.users.find(u => u.email === authForm.email)) {
                setAuthError("อีเมลนี้ถูกใช้งานแล้ว");
                setAuthLoading(false);
                return;
            }
            
            const newUser = {
                id: `u${Date.now()}`,
                name: authForm.name,
                email: authForm.email,
                password: authForm.password,
                role: authForm.role,
                balance: 0,
                credits_owned: 0
            };
            
            setDb(prev => ({ ...prev, users: [...prev.users, newUser] }));
            setCurrentUser(newUser);
            setView(newUser.role);
            setShowAuthModal(false);
            setAuthError('');
            alert(`ยินดีต้อนรับคุณ ${newUser.name}! ลงทะเบียนสำเร็จ`);
        }
        setAuthLoading(false);
    }, 1000);
  };

  const openAuthModal = (mode = 'login', defaultRole = 'farmer') => {
    setAuthMode(mode);
    setAuthForm(prev => ({ ...prev, role: defaultRole }));
    setAuthError('');
    setShowPassword(false);
    setShowAuthModal(true);
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setView('landing');
    setMobileMenuOpen(false);
  };

  // Farmer Actions
  const addProject = (projectData) => {
    const newProject = { 
        ...projectData, 
        id: `p${Date.now()}`, 
        owner_id: currentUser.id, 
        status: 'pending',
        lat: parseFloat(projectData.lat), // Ensure number
        lng: parseFloat(projectData.lng), // Ensure number
        area: parseFloat(projectData.area) // Ensure number
    };
    setDb(prev => ({ ...prev, projects: [...prev.projects, newProject] }));
    alert("บันทึกข้อมูลแปลงเกษตรแล้ว! กรุณารอเจ้าหน้าที่ตรวจสอบ");
  };

  const createListing = (projectId, volume, price) => {
    const volNum = parseFloat(volume);
    const priceNum = parseFloat(price);

    if (isNaN(volNum) || volNum <= 0) return alert("กรุณาระบุจำนวนที่ถูกต้อง");
    if (isNaN(priceNum) || priceNum <= 0) return alert("กรุณาระบุราคาที่ถูกต้อง");

    const newListing = {
      id: `l${Date.now()}`,
      project_id: projectId,
      seller_id: currentUser.id,
      vintage_year: new Date().getFullYear(),
      total_vol: volNum,
      remaining: volNum,
      price: priceNum,
      status: 'active'
    };
    setDb(prev => ({ ...prev, listings: [...prev.listings, newListing] }));
    alert("ประกาศขายเครดิตเรียบร้อย!");
  };

  // Wallet Actions
  const handleTopUp = (amount) => {
      const newTx = {
          id: `w${Date.now()}`,
          user_id: currentUser.id,
          type: 'deposit',
          amount: amount,
          date: new Date().toISOString().split('T')[0],
          status: 'completed',
          method: 'Bank Transfer'
      };
      
      const updatedUser = { ...currentUser, balance: currentUser.balance + amount };
      
      setDb(prev => ({
          ...prev,
          users: prev.users.map(u => u.id === currentUser.id ? updatedUser : u),
          wallet_txs: [...prev.wallet_txs, newTx]
      }));
      setCurrentUser(updatedUser);
      alert(`เติมเงิน ${formatCurrency(amount)} สำเร็จ!`);
  };

  const handleWithdraw = (amount) => {
      const newTx = {
          id: `w${Date.now()}`,
          user_id: currentUser.id,
          type: 'withdraw',
          amount: amount,
          date: new Date().toISOString().split('T')[0],
          status: 'completed',
          method: 'Bank Transfer'
      };

      const updatedUser = { ...currentUser, balance: currentUser.balance - amount };

      setDb(prev => ({
          ...prev,
          users: prev.users.map(u => u.id === currentUser.id ? updatedUser : u),
          wallet_txs: [...prev.wallet_txs, newTx]
      }));
      setCurrentUser(updatedUser);
      alert(`แจ้งถอนเงิน ${formatCurrency(amount)} สำเร็จ! เงินจะเข้าบัญชีภายใน 24 ชม.`);
  };

  // Admin Actions
  const verifyProject = (projectId) => {
    if(!confirm("ยืนยันการอนุมัติโครงการนี้?")) return;
    setDb(prev => ({
      ...prev,
      projects: prev.projects.map(p => p.id === projectId ? { ...p, status: 'verified' } : p)
    }));
    alert("อนุมัติโครงการเรียบร้อย");
  };

  const requestInfoProject = (projectId) => {
    const reason = prompt("ระบุข้อมูลที่ต้องการเพิ่มเติม:");
    if (reason) {
      setDb(prev => ({
        ...prev,
        projects: prev.projects.map(p => p.id === projectId ? { ...p, status: 'needs_info' } : p)
      }));
      alert("ส่งคำขอข้อมูลเพิ่มเติมไปยังเกษตรกรแล้ว");
    }
  };

  // Buyer Actions
  const buyCredit = (listingId, amount) => {
    const listing = db.listings.find(l => l.id === listingId);
    if (!listing) return alert("ไม่พบรายการขาย");
    
    if (listing.remaining < amount) {
      alert("เครดิตคงเหลือไม่พอขาย");
      return;
    }
    const totalPrice = amount * listing.price;
    
    if (currentUser.balance < totalPrice && currentUser.role === 'buyer') {
         if (currentUser.balance < totalPrice) {
             alert("ยอดเงินในบัญชีของคุณไม่เพียงพอ กรุณาเติมเงินที่เมนู My Wallet");
             setShowWallet(true);
             return;
         }
    }

    if (!confirm(`ยืนยันการซื้อ ${amount} ตัน รวมเป็นเงิน ${formatCurrency(totalPrice)}?`)) return;

    // 1. Create Transaction
    const newTx = {
      id: `t${Date.now()}`,
      buyer_id: currentUser.id,
      listing_id: listingId,
      amount: parseFloat(amount),
      price: totalPrice,
      date: new Date().toISOString().split('T')[0],
      status: 'completed'
    };

    // 2. Update Listing Remaining
    const updatedListings = db.listings.map(l => 
      l.id === listingId ? { ...l, remaining: l.remaining - amount } : l
    );

    // 3. Update Seller Balance & Buyer Balance/Credits
    const updatedUsers = db.users.map(u => {
        if (u.id === listing.seller_id) return { ...u, balance: u.balance + totalPrice };
        if (u.id === currentUser.id) return { ...u, balance: u.balance - totalPrice, credits_owned: (u.credits_owned || 0) + amount };
        return u;
    });

    // 4. Generate Cert
    const newCert = {
      id: `c${Date.now()}`,
      transaction_id: newTx.id,
      owner_id: currentUser.id,
      serial: `T-CEX-${new Date().getFullYear()}-${Math.floor(Math.random()*10000)}`,
      amount: parseFloat(amount),
      retired_at: new Date().toISOString()
    };

    setDb(prev => ({
      ...prev,
      users: updatedUsers,
      transactions: [...prev.transactions, newTx],
      listings: updatedListings,
      certificates: [...prev.certificates, newCert]
    }));
    
    // Update current user state immediately for UI reflect
    setCurrentUser(prev => ({ ...prev, balance: prev.balance - totalPrice, credits_owned: (prev.credits_owned || 0) + amount }));

    alert(`ซื้อสำเร็จ! คุณได้รับใบรับรองคาร์บอนเครดิต ${amount} ตัน`);
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Prompt:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300&display=swap');
        
        body, .font-sans {
          font-family: 'Prompt', sans-serif !important;
        }
        
        /* Custom Scrollbar */
        ::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        ::-webkit-scrollbar-track {
          background: transparent;
        }
        ::-webkit-scrollbar-thumb {
          background: #cbd5e1; 
          border-radius: 4px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: #94a3b8; 
        }
      `}</style>
      <Navbar 
        currentUser={currentUser} 
        setView={setView} 
        handleLogout={handleLogout} 
        openAuthModal={openAuthModal} 
        mobileMenuOpen={mobileMenuOpen} 
        setMobileMenuOpen={setMobileMenuOpen} 
      />
      <AuthModal 
        show={showAuthModal} 
        onClose={() => setShowAuthModal(false)} 
        mode={authMode} 
        setMode={setAuthMode} 
        form={authForm} 
        setForm={setAuthForm} 
        loading={authLoading} 
        error={authError} 
        setError={setAuthError} 
        onSubmit={handleAuthSubmit} 
        showPass={showPassword} 
        setShowPass={setShowPassword} 
      />
      <WalletModal 
        show={showWallet}
        onClose={() => setShowWallet(false)}
        currentUser={currentUser}
        db={db}
        onTopUp={handleTopUp}
        onWithdraw={handleWithdraw}
      />

      {view === 'landing' && <LandingPage openAuthModal={openAuthModal} />}
      {view === 'farmer' && (
        <FarmerDashboard 
          currentUser={currentUser} 
          db={db} 
          addProject={addProject} 
          createListing={createListing} 
          toggleWallet={() => setShowWallet(true)}
        />
      )}
      {view === 'buyer' && <BuyerDashboard currentUser={currentUser} db={db} buyCredit={buyCredit} toggleWallet={() => setShowWallet(true)} />}
      {view === 'admin' && <AdminDashboard db={db} verifyProject={verifyProject} requestInfoProject={requestInfoProject} />}
    </>
  );
};

export default App;