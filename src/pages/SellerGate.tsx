import React, { useState } from 'react';
import { Lock, ArrowLeft, ShieldCheck, Loader2, LogOut } from 'lucide-react';
import { useNursery } from '../context/NurseryContext';
import { Link } from '../lib/router';

export const SellerGate: React.FC = () => {
  const { sellerLoginWithGoogle, firebaseUser, sellerLogout } = useNursery();
  const [code, setCode] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setErrMsg('Please enter your owner access passcode.');
      return;
    }
    setErrMsg('');
    setLoading(true);
    try {
      const res = await sellerLoginWithGoogle(code);
      if (!res.ok) {
        setErrMsg(res.error || 'Authentication failed. Please check your passcode.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] bg-[#F8FBF8] flex items-center justify-center px-4 py-10">
      <div className="bg-white rounded-[12px] border border-[#E4E8E5] shadow-md p-6 sm:p-8 w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-bold text-2xl text-[#0F4229]">Green Heaven Owner Access</h1>
          <p className="text-sm text-[#525368]">
            Private owner access. Enter your authorized passcode and verify with your Google account to manage the live plant catalogue, inventory and customer orders.
          </p>
        </div>

        {firebaseUser && (
          <div className="p-3 rounded-[8px] bg-[#E8F5E9]/60 border border-[#348E38]/30 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#348E38] shrink-0" />
              <div className="truncate">
                <span className="text-[#525368] block text-[11px]">Google Account Connected</span>
                <strong className="text-[#0F4229] truncate block">{firebaseUser.email}</strong>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void sellerLogout()}
              className="text-[11px] font-semibold text-[#525368] hover:text-[#C93B2B] inline-flex items-center gap-1 shrink-0"
              title="Switch Google Account"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Switch</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="pc" className="block text-xs font-semibold text-[#0F4229] mb-1.5">
              Owner Access Passcode *
            </label>
            <input
              id="pc"
              type="password"
              autoFocus
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setErrMsg('');
              }}
              className="w-full border border-[#E4E8E5] rounded-[8px] px-3.5 py-2.5 text-base sm:text-sm text-[#0F4229] focus:outline-none focus:border-[#348E38]"
              placeholder="Enter owner access passcode"
            />
            {errMsg && (
              <p role="alert" className="text-xs text-[#C93B2B] font-medium mt-1.5">
                {errMsg}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#348E38] hover:bg-[#2A742E] disabled:opacity-60 text-white font-semibold text-sm py-3 rounded-[8px] transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying &amp; Connecting Cloud Database...</span>
              </>
            ) : (
              <span>
                {firebaseUser
                  ? 'Unlock Seller Hub'
                  : 'Verify Passcode & Sign In with Google'}
              </span>
            )}
          </button>
        </form>

        <Link
          to="/"
          className="inline-flex items-center justify-center gap-1.5 w-full text-xs font-semibold text-[#525368] hover:text-[#0F4229]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Customer Storefront
        </Link>
      </div>
    </div>
  );
};
