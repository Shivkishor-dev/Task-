import React, { useEffect, useState } from 'react';
import { auth, db } from './firebase';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut 
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  query, 
  where, 
  getDocs,
  updateDoc,
  increment,
  addDoc,
  serverTimestamp,
  orderBy
} from 'firebase/firestore';
import { useAtom } from 'jotai';
import { userAtom, loadingAtom, tasksAtom } from './store';
import { MOCK_TASKS, Task } from './data/tasks';
import { 
  Wallet, 
  Trophy, 
  Users, 
  User as UserIcon, 
  LogOut, 
  Plus, 
  CheckCircle2, 
  Info,
  Star,
  ChevronRight,
  TrendingUp,
  Gift,
  Shield,
  ChevronLeft,
  FileText,
  Share2,
  Cpu,
  Video,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const Navbar = ({ onSignOut, balance }: { onSignOut: () => void, balance: number }) => (
  <nav className="fixed top-0 left-0 right-0 bg-white border-b border-gray-100 z-50 h-16 px-4 flex items-center justify-between">
    <div className="flex items-center gap-2">
      <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center text-white font-bold text-xl font-sans">
        E
      </div>
      <span className="font-bold text-xl text-gray-900 tracking-tight">Earnify</span>
    </div>
    <div className="flex items-center gap-3">
      <div className="bg-orange-50 px-3 py-1.5 rounded-full flex items-center gap-2 border border-orange-100">
        <Wallet className="w-4 h-4 text-orange-600" />
        <span className="font-bold text-orange-700">₹{balance}</span>
      </div>
      <button 
        onClick={onSignOut}
        className="p-2 hover:bg-gray-50 rounded-full text-gray-400 transition-colors"
      >
        <LogOut className="w-5 h-5" />
      </button>
    </div>
  </nav>
);

const MobileNav = ({ activeTab, setTab, isAdmin }: { activeTab: string, setTab: (t: string) => void, isAdmin?: boolean }) => {
  const tabs = [
    { id: 'tasks', icon: Trophy, label: 'Tasks' },
    { id: 'wallet', icon: Wallet, label: 'Wallet' },
    { id: 'refer', icon: Users, label: 'Refer' },
    { id: 'profile', icon: UserIcon, label: 'Profile' },
  ];

  if (isAdmin) {
    tabs.push({ id: 'admin', icon: Shield, label: 'Admin' });
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-50 h-20 px-6 flex items-center justify-between">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => setTab(tab.id)}
            className={cn(
              "flex flex-col items-center gap-1 transition-all",
              isActive ? "text-orange-500 scale-105" : "text-gray-400"
            )}
          >
            <Icon className={cn("w-6 h-6", isActive && "fill-orange-500/10")} />
            <span className="text-[10px] font-bold uppercase tracking-wider">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

interface TaskCardProps {
  task: Task;
  onComplete: (t: Task) => void;
}

const TaskCard: React.FC<TaskCardProps> = ({ task, onComplete }) => {
  const CategoryIcon = 
    task.category === 'Survey' ? FileText :
    task.category === 'Social' ? Share2 :
    task.category === 'Testing' ? Cpu : Video;

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-[2rem] p-6 border border-gray-100 shadow-sm relative overflow-hidden group hover:border-orange-200 transition-all active:scale-[0.98]"
    >
      <div className="flex justify-between items-start mb-4">
        <div className={cn(
          "flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
          task.category === 'Survey' ? "bg-blue-50 text-blue-600" :
          task.category === 'Social' ? "bg-purple-50 text-purple-600" :
          task.category === 'Testing' ? "bg-green-50 text-green-600" : "bg-orange-50 text-orange-600"
        )}>
          <CategoryIcon className="w-3 h-3" />
          {task.category}
        </div>
        <div className="flex items-center gap-1 text-orange-500 text-sm font-bold bg-orange-50 px-2 py-0.5 rounded-lg">
          <Star className="w-3.5 h-3.5 fill-orange-500" />
          {task.rating}
        </div>
      </div>
      
      <h3 className="font-black text-xl text-gray-900 mb-2 leading-tight">{task.title}</h3>
      <p className="text-gray-500 text-sm mb-6 line-clamp-2 font-medium leading-relaxed">{task.description}</p>
      
      <div className="flex items-center justify-between pt-4 border-t border-gray-50">
        <div>
          <p className="text-gray-400 text-[10px] uppercase font-black tracking-tighter mb-0.5">You Earn</p>
          <p className="text-2xl font-black text-gray-900 italic">₹{task.rewardAmount}</p>
        </div>
        <button 
          onClick={() => onComplete(task)}
          className="bg-gray-900 text-white font-black py-3.5 px-6 rounded-2xl hover:bg-orange-500 transition-all flex items-center gap-2 group shadow-xl shadow-gray-100 hover:shadow-orange-100"
        >
          Start
          <ExternalLink className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </button>
      </div>
    </motion.div>
  );
};

const TaskModal = ({ task, onClose, onFinish }: { task: Task | null, onClose: () => void, onFinish: (t: Task) => void }) => {
  const [step, setStep] = useState<'instructions' | 'proof'>('instructions');
  const [proof, setProof] = useState('');
  const [isStarting, setIsStarting] = useState(false);

  if (!task) return null;

  const handleStart = () => {
    setIsStarting(true);
    // Simulate opening the external link
    setTimeout(() => {
      if (task.url) window.open(task.url, '_blank');
      setStep('proof');
      setIsStarting(false);
    }, 1000);
  };

  const handleFinish = () => {
    if (proof.length < 3) {
      alert("Please provide valid proof of completion.");
      return;
    }
    onFinish(task);
    setStep('instructions');
    setProof('');
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl"
      >
        <div className="p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-black text-gray-900 mb-2">{task.title}</h2>
            <div className="flex items-center gap-4 text-sm text-gray-500 mb-6 font-mono">
              <span className="flex items-center gap-1 text-orange-600 font-bold bg-orange-50 px-2 py-0.5 rounded">₹{task.rewardAmount}</span>
              <span className="flex items-center gap-1 uppercase tracking-tighter">Est. {task.duration}</span>
            </div>

            <AnimatePresence mode="wait">
              {step === 'instructions' ? (
                <motion.div 
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="bg-blue-50 p-5 rounded-2xl border border-blue-100">
                    <h4 className="flex items-center gap-1.5 font-black text-blue-900 mb-3 uppercase text-[10px] tracking-widest">
                      <Info className="w-3.5 h-3.5" /> Task Rules
                    </h4>
                    <p className="text-blue-800 text-sm whitespace-pre-line leading-relaxed font-medium">
                      {task.instructions}
                    </p>
                  </div>
                  <button 
                    onClick={handleStart}
                    disabled={isStarting}
                    className="w-full bg-gray-900 text-white font-black py-4 rounded-2xl hover:bg-gray-800 shadow-xl shadow-gray-200 transition-all flex items-center justify-center gap-2 group"
                  >
                    {isStarting ? "Opening Task..." : "Open Task & Start"}
                    {!isStarting && <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
                  </button>
                </motion.div>
              ) : (
                <motion.div 
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="bg-green-50 p-5 rounded-2xl border border-green-100">
                    <p className="text-green-800 text-sm font-bold flex items-center gap-2">
                       <CheckCircle2 className="w-4 h-4" /> Link opened! Now complete the task.
                    </p>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2 px-1">Proof of Completion (ID/Code/Text)</label>
                    <textarea 
                      value={proof}
                      onChange={(e) => setProof(e.target.value)}
                      placeholder="e.g. My username is @official..."
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl p-4 font-medium text-sm focus:border-orange-500 transition-colors focus:outline-none min-h-[100px] resize-none"
                    />
                  </div>
                  <button 
                    onClick={handleFinish}
                    className="w-full bg-orange-500 text-white font-black py-4 rounded-2xl hover:bg-orange-600 shadow-xl shadow-orange-100 transition-all flex items-center justify-center gap-2 group"
                  >
                    Submit Proof & Claim
                    <Gift className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          <button 
            onClick={() => {
              onClose();
              setTimeout(() => {setStep('instructions'); setProof('');}, 300);
            }}
            className="w-full py-2 text-gray-400 font-bold hover:text-gray-600 transition-colors"
          >
            Cancel Task
          </button>
        </div>
      </motion.div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useAtom(userAtom);
  const [loading, setLoading] = useAtom(loadingAtom);
  const [, setTasks] = useAtom(tasksAtom);
  const [activeTab, setActiveTab] = useState('tasks');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [adminWithdrawals, setAdminWithdrawals] = useState<any[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [confirmingWithdraw, setConfirmingWithdraw] = useState<string | null>(null);

  const filteredTasks = categoryFilter === 'All' 
    ? MOCK_TASKS 
    : MOCK_TASKS.filter(t => t.category === categoryFilter);

  const setAppUser = (u: any) => (setUser as any)(u);
  const setAppLoading = (l: boolean) => (setLoading as any)(l);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Fetch or create user profile
        const userRef = doc(db, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          setAppUser(userSnap.data() as any);
        } else {
          const newUser = {
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName || 'Learner',
            email: firebaseUser.email || '',
            walletBalance: 0,
            referralCode: Math.random().toString(36).substring(7).toUpperCase(),
            tasksCompleted: 0,
            rating: 5,
            createdAt: new Date().toISOString()
          };
          await setDoc(userRef, newUser);
          setAppUser(newUser);
        }

        // Seed tasks if they don't exist (Demo purposes)
        for (const task of MOCK_TASKS) {
          const taskRef = doc(db, 'tasks', task.id);
          // Only attempt to seed if we can (Rules might block this if not admin, but for first user it works or we skip)
          try {
            const taskSnap = await getDoc(taskRef);
            if (!taskSnap.exists()) {
              await setDoc(taskRef, task);
            }
          } catch(e) {
            console.log("Seeding skipped or not permitted:", e);
          }
        }

        setTasks(MOCK_TASKS);

        // Fetch user withdrawals
        const q = query(collection(db, 'withdrawals'), where('userId', '==', firebaseUser.uid));
        const withdrawalSnap = await getDocs(q);
        const withdrawalList = withdrawalSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setWithdrawals(withdrawalList);

        // Check if admin
        if (firebaseUser.email === 'broms7009@gmail.com') {
          setIsAdmin(true);
          const allWq = query(collection(db, 'withdrawals'), orderBy('requestedAt', 'desc'));
          const allWSnap = await getDocs(allWq);
          setAdminWithdrawals(allWSnap.docs.map(d => ({ id: d.id, ...d.data() })));
        }
      } else {
        setAppUser(null);
      }
      setAppLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Sign in failed", error);
    }
  };

  const handleSignOut = () => signOut(auth);

  const handleMarkPaid = async (withdrawId: string) => {
    if (!confirm("Have you ACTUALLY sent the money via UPI? Only click OK if payment is successful.")) return;
    
    try {
      const wRef = doc(db, 'withdrawals', withdrawId);
      await updateDoc(wRef, { status: 'processed' });
      setAdminWithdrawals(prev => prev.map(w => w.id === withdrawId ? { ...w, status: 'processed' } : w));
    } catch (e: any) {
      alert("Error: " + e.message);
    }
  };

  const handleWithdrawal = async (amount: number, upiId: string) => {
    if (!user) return;
    if (amount <= 0 || amount > user.walletBalance) {
      alert("Invalid balance amount.");
      return;
    }

    try {
      // 0. Call real-world backend payout API
      const payoutResponse = await fetch('/api/payout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, upiId, userId: user.uid })
      });
      
      const payoutResult = await payoutResponse.json();
      if (!payoutResponse.ok) {
        throw new Error(payoutResult.error || "Backend payout failed");
      }

      // 1. Log withdrawal in Firestore
      const isManual = payoutResult.mode === 'manual';
      await addDoc(collection(db, 'withdrawals'), {
        userId: user.uid,
        amount: amount,
        upiId: upiId,
        status: isManual ? 'pending' : 'processed', 
        requestedAt: serverTimestamp(),
        payout_id: payoutResult.payout_id || null,
        upi_link: payoutResult.upi_link || null
      });

      // 2. Deduct from wallet
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        walletBalance: increment(-amount)
      });

      // 3. Update local state
      setAppUser({
        ...user,
        walletBalance: user.walletBalance - amount
      });
      
      const newWithdrawal = {
        userId: user.uid,
        amount: amount,
        upiId: upiId,
        status: isManual ? 'pending' : 'processed',
        requestedAt: new Date()
      };
      setWithdrawals([newWithdrawal, ...withdrawals]);

      setIsWithdrawModalOpen(false);
      
      const successMsg = isManual 
        ? "Withdrawal request submitted! Admin will pay you via UPI QR/Manual transfer."
        : "Withdrawal initiated successfully via Cashfree!";
        
      alert(successMsg);
    } catch (error: any) {
      console.error("Withdrawal failed", error);
      alert("Failed to initiate withdrawal: " + error.message);
    }
  };

  const handleCompleteTask = async (task: Task) => {
    if (!user) return;

    try {
      // 1. Update wallet balance
      const newBalance = user.walletBalance + task.rewardAmount;
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        walletBalance: increment(task.rewardAmount),
        tasksCompleted: increment(1)
      });

      // 2. Log completion
      await addDoc(collection(db, 'completed_tasks'), {
        userId: user.uid,
        taskId: task.id,
        status: 'completed',
        rewardEarned: task.rewardAmount,
        completedAt: serverTimestamp()
      });

      // 3. Update local state
      setAppUser({
        ...user,
        walletBalance: newBalance,
        tasksCompleted: user.tasksCompleted + 1
      });

      setSelectedTask(null);
      alert(`Success! ₹${task.rewardAmount} added to your wallet.`);
    } catch (error: any) {
      console.error("Task completion failed", error);
      const errorMsg = error?.message || "Unknown error";
      alert(`Error completing task: ${errorMsg}. Please try again.`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F9FAFB] items-center justify-center p-6 text-center">
        <motion.div
           initial={{ opacity: 0, scale: 0.9 }}
           animate={{ opacity: 1, scale: 1 }}
           className="bg-white p-10 rounded-[3rem] shadow-xl border border-gray-100 max-w-sm w-full"
        >
          <div className="w-20 h-20 bg-orange-500 rounded-3xl mx-auto flex items-center justify-center text-white text-4xl mb-8 transform -rotate-6 shadow-2xl shadow-orange-200">
            ₹
          </div>
          <h1 className="text-4xl font-black text-gray-900 mb-4 tracking-tight">Earn Money Daily</h1>
          <p className="text-gray-500 mb-8 leading-relaxed">
            Join thousands of users earning real money through simple digital tasks.
          </p>
          <button 
            onClick={handleSignIn}
            className="w-full bg-gray-900 text-white font-bold py-5 rounded-2xl hover:bg-gray-800 transition-all shadow-lg active:scale-95 flex items-center justify-center gap-3"
          >
            <img src="https://www.google.com/favicon.ico" className="w-5 h-5 invert" alt="" />
            Continue with Google
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-32">
      <Navbar onSignOut={handleSignOut} balance={user.walletBalance} />
      
      <main className="max-w-md mx-auto pt-24 px-4">
        <AnimatePresence mode="wait">
          {activeTab === 'tasks' && (
            <motion.div 
               key="tasks"
               initial={{ opacity: 0, x: 20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: -20 }}
               className="space-y-6"
            >
              <div className="mb-4">
                <h2 className="text-2xl font-black text-gray-900 leading-none mb-2 italic uppercase">Available Tasks</h2>
                <p className="text-gray-400 text-sm font-bold tracking-tight">Complete more to level up your earnings!</p>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar">
                {['All', 'Survey', 'Social', 'Testing', 'Video'].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={cn(
                      "px-5 py-2.5 rounded-2xl text-xs font-black transition-all whitespace-nowrap border-2",
                      categoryFilter === cat 
                        ? "bg-gray-900 border-gray-900 text-white shadow-lg shadow-gray-200" 
                        : "bg-white border-transparent text-gray-400 hover:border-gray-100"
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="space-y-4">
                {filteredTasks.length > 0 ? (
                  filteredTasks.map(task => (
                    <TaskCard key={task.id} task={task} onComplete={setSelectedTask} />
                  ))
                ) : (
                  <div className="bg-white p-12 rounded-[2rem] text-center border-2 border-dashed border-gray-50">
                    <p className="text-gray-400 font-bold italic">No tasks found in this category.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'wallet' && (
            <motion.div 
               key="wallet"
               initial={{ opacity: 0, x: 20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: -20 }}
               className="space-y-6"
            >
              <div className="bg-gray-900 text-white p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-40 h-40 bg-orange-500 rounded-full blur-[80px] opacity-20 -mr-20 -mt-20 group-hover:opacity-40 transition-opacity" />
                <p className="text-gray-400 text-xs font-bold uppercase tracking-[0.2em] mb-2">Total Balance</p>
                <h3 className="text-6xl font-black mb-8 italic">₹{user.walletBalance}</h3>
                <div className="flex gap-4">
                  <button 
                    onClick={() => setIsWithdrawModalOpen(true)}
                    className="flex-1 bg-white text-gray-900 py-4 rounded-2xl font-black hover:bg-gray-100 active:scale-95 transition-all"
                  >
                    Withdraw
                  </button>
                  <button className="flex-1 bg-gray-800 text-white py-4 rounded-2xl font-black hover:bg-gray-700 active:scale-95 transition-all">Support</button>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold text-gray-900 px-2 tracking-tight">Recent Activity</h4>
                {withdrawals.length === 0 ? (
                  <div className="bg-white p-8 rounded-3xl border border-dashed border-gray-200 text-center">
                    <p className="text-gray-400 text-sm italic">No recent transactions</p>
                  </div>
                ) : (
                  withdrawals.map((w, i) => (
                    <div key={i} className="bg-white p-5 rounded-2xl border border-gray-100 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center",
                          w.status === 'pending' ? "bg-amber-50 text-amber-600" : "bg-green-50 text-green-600"
                        )}>
                          <Wallet className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">Withdrawal Request</p>
                          <p className="text-[10px] text-gray-400 font-mono italic">{w.requestedAt?.toDate ? w.requestedAt.toDate().toLocaleDateString() : 'Just now'}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-gray-900">-₹{w.amount}</p>
                        <span className={cn(
                          "text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded",
                          w.status === 'pending' ? "text-amber-600 bg-amber-50" : "text-green-600 bg-green-50"
                        )}>
                          {w.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="bg-white p-6 rounded-3xl border border-gray-100">
                <h4 className="font-bold text-gray-900 mb-4">Earnings Overview</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-orange-50 rounded-2xl">
                    <p className="text-orange-600 text-[10px] font-black uppercase mb-1">Lifetime</p>
                    <p className="text-xl font-bold text-gray-900">₹{user.walletBalance + 50}</p>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-2xl">
                    <p className="text-blue-600 text-[10px] font-black uppercase mb-1">Tasks Done</p>
                    <p className="text-xl font-bold text-gray-900">{user.tasksCompleted}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'refer' && (
            <motion.div 
               key="refer"
               initial={{ opacity: 0, x: 20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: -20 }}
               className="text-center"
            >
              <div className="bg-gradient-to-br from-orange-400 to-orange-600 p-8 rounded-[3rem] text-white mb-8 shadow-xl">
                 <Gift className="w-16 h-16 mx-auto mb-6 drop-shadow-lg" />
                 <h2 className="text-3xl font-black mb-2 italic">Refer & Earn</h2>
                 <p className="text-orange-100 mb-6 text-sm">Earn ₹50 for every friend you invite!</p>
                 <div className="bg-white/20 backdrop-blur-md p-4 rounded-2xl font-mono text-2xl font-bold border border-white/30 tracking-widest">
                   {user.referralCode}
                 </div>
              </div>
              <button className="w-full bg-gray-900 text-white font-black py-5 rounded-2xl shadow-lg active:scale-95 transition-all mb-4">Share Your Link</button>
              <p className="text-gray-400 text-xs">T&C Apply. Reward credited after their first task.</p>
            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div 
               key="profile"
               initial={{ opacity: 0, x: 20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: -20 }}
               className="space-y-4"
            >
              <div className="flex items-center gap-6 mb-8 bg-white p-6 rounded-3xl border border-gray-100">
                <div className="w-20 h-20 bg-orange-100 rounded-[2rem] flex items-center justify-center overflow-hidden">
                   <UserIcon className="w-10 h-10 text-orange-500" />
                </div>
                <div>
                   <h2 className="text-2xl font-black text-gray-900 mb-1">{user.displayName}</h2>
                   <p className="text-gray-400 text-sm font-mono">{user.email}</p>
                   {user.email === 'broms7009@gmail.com' ? (
                      <div className="mt-2 inline-flex items-center gap-1.5 bg-green-50 text-green-600 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-green-100">
                        <Shield className="w-3 h-3" /> Admin Verified
                      </div>
                    ) : (
                      <div className="mt-2 inline-flex items-center gap-1.5 bg-gray-50 text-gray-400 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-gray-100">
                        Standard User
                      </div>
                    )}
                </div>
              </div>
              
              <div className="grid grid-cols-1 gap-2">
                {[
                  { icon: UserIcon, label: 'Account Details' },
                  { icon: Gift, label: 'Claim Rewards' },
                  { icon: Info, label: 'Help & Support' },
                  { icon: LogOut, label: 'Sign Out', danger: true, onClick: handleSignOut },
                ].map((item, i) => (
                  <button 
                    key={i}
                    onClick={item.onClick}
                    className={cn(
                      "flex items-center justify-between p-5 bg-white rounded-2xl border border-gray-100 hover:bg-gray-50 transition-colors",
                      item.danger && "text-red-500"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <item.icon className="w-5 h-5" />
                      <span className="font-bold">{item.label}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300" />
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'admin' && isAdmin && (
            <motion.div 
               key="admin"
               initial={{ opacity: 0, x: 20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: -20 }}
               className="space-y-6 pb-24"
            >
              <div className="mb-4">
                <h2 className="text-2xl font-black text-gray-900">Admin Panel</h2>
                <p className="text-gray-500 text-sm font-medium italic mb-6">Manage all withdrawal requests</p>
                
                <div className="bg-amber-50 p-4 rounded-3xl border border-amber-100">
                  <p className="text-[10px] text-amber-700 font-bold leading-relaxed flex items-center gap-2 italic uppercase tracking-wider">
                    <Info className="w-3.5 h-3.5" /> Safety Check
                  </p>
                  <p className="text-amber-800 text-[11px] font-bold mt-1">
                    Pehle "Open UPI App" karke real payment karein, uske baad hi "Mark Paid" karein.
                  </p>
                </div>
              </div>

              {adminWithdrawals.length === 0 ? (
                <div className="bg-white p-12 rounded-[2.5rem] text-center border-2 border-dashed border-gray-100">
                  <p className="text-gray-400">No withdrawal requests found.</p>
                </div>
              ) : (
                adminWithdrawals.map((w) => (
                  <div key={w.id} className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">User ID: {w.userId.slice(0, 8)}...</p>
                        <p className="text-lg font-black text-gray-900">₹{w.amount}</p>
                        <p className="text-[10px] text-gray-400 italic">Requested: {w.requestedAt?.toDate ? w.requestedAt.toDate().toLocaleString() : 'Just now'}</p>
                      </div>
                      <span className={cn(
                        "text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full",
                        w.status === 'pending' ? "text-amber-600 bg-amber-50" : "text-green-600 bg-green-50"
                      )}>
                        {w.status}
                      </span>
                    </div>
                    
                    <div className="bg-gray-50 p-4 rounded-xl space-y-2 border border-gray-100">
                       <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">User's UPI ID</p>
                       <p className="font-mono text-sm break-all font-black text-gray-800">{w.upiId}</p>
                    </div>

                    {w.status === 'pending' && (
                      <div className="flex gap-2 pt-2">
                        <button 
                          onClick={() => window.open(w.upi_link || `upi://pay?pa=${w.upiId}&pn=User&am=${w.amount}&cu=INR`, '_blank')}
                          className="flex-1 bg-gray-900 text-white py-4 rounded-2xl font-black text-xs hover:bg-gray-800 transition-all flex items-center justify-center gap-2 active:scale-95"
                        >
                          <Wallet className="w-4 h-4" /> Pay via UPI
                        </button>
                        <button 
                          onClick={() => handleMarkPaid(w.id)}
                          className="flex-1 bg-green-500 text-white py-4 rounded-2xl font-black text-xs hover:bg-green-600 transition-all flex items-center justify-center gap-2 active:scale-95 shadow-lg shadow-green-100"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Mark Paid
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <MobileNav activeTab={activeTab} setTab={setActiveTab} isAdmin={isAdmin} />
      <TaskModal 
        task={selectedTask} 
        onClose={() => setSelectedTask(null)} 
        onFinish={handleCompleteTask} 
      />
      <WithdrawModal
        isOpen={isWithdrawModalOpen}
        onClose={() => setIsWithdrawModalOpen(false)}
        onConfirm={handleWithdrawal}
        maxBalance={user.walletBalance}
      />
    </div>
  );
}

const WithdrawModal = ({ isOpen, onClose, onConfirm, maxBalance }: { isOpen: boolean, onClose: () => void, onConfirm: (amt: number, upi: string) => void, maxBalance: number }) => {
  const [amount, setAmount] = useState<string>('');
  const [upiId, setUpiId] = useState<string>('');
  const [step, setStep] = useState<'details' | 'summary'>('details');

  if (!isOpen) return null;

  const handleNext = () => {
    if (amount && upiId && Number(amount) <= maxBalance) {
      setStep('summary');
    }
  };

  const handleFinalConfirm = () => {
    onConfirm(Number(amount), upiId);
    setStep('details');
    setAmount('');
    setUpiId('');
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl p-8"
      >
        <AnimatePresence mode="wait">
          {step === 'details' ? (
            <motion.div
              key="details"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <h2 className="text-2xl font-black text-gray-900 italic uppercase tracking-tight">Withdraw Funds</h2>
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Withdraw Amount (Max ₹{maxBalance})</label>
                  <input 
                    type="number" 
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl p-4 font-black text-lg focus:border-orange-500 transition-colors focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">UPI ID (e.g., user@upi)</label>
                  <input 
                    type="text" 
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@bank"
                    className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl p-4 font-black focus:border-orange-500 transition-colors focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <button 
                  disabled={!amount || !upiId || Number(amount) > maxBalance || Number(amount) < 10}
                  onClick={handleNext}
                  className="w-full bg-gray-900 text-white font-black py-4 rounded-2xl hover:bg-gray-800 disabled:opacity-50 transition-all shadow-xl shadow-gray-200"
                >
                  Review Request
                </button>
                <button onClick={onClose} className="w-full py-2 text-gray-400 font-bold hover:text-gray-600">Cancel</button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="summary"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-black text-gray-900 mb-2">Confirm Withdrawal</h2>
                <p className="text-gray-500 text-sm font-medium">Please double check your details before proceeding.</p>
              </div>

              <div className="bg-gray-50 p-6 rounded-2xl space-y-4 border border-gray-100">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Amount</span>
                  <span className="text-xl font-black text-gray-900 italic">₹{amount}</span>
                </div>
                <div className="h-px bg-gray-200" />
                <div>
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">UPI Destination</span>
                  <span className="font-mono text-sm font-black break-all text-gray-800">{upiId}</span>
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                <p className="text-[10px] text-blue-800 font-bold leading-relaxed">
                  * Verify your UPI ID carefully. Wrong details may lead to loss of funds.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={handleFinalConfirm}
                  className="w-full bg-orange-500 text-white font-black py-4 rounded-2xl hover:bg-orange-600 shadow-xl shadow-orange-100 transition-all active:scale-95"
                >
                  Send Request
                </button>
                <button onClick={() => setStep('details')} className="w-full py-2 text-gray-400 font-bold hover:text-gray-600">Go Back</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
