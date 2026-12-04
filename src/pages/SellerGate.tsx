import React, { useState } from 'react';
import { Lock, ArrowLeft } from 'lucide-react';
import { useNursery } from '../context/NurseryContext';
import { Link } from '../lib/router';

export const SellerGate: React.FC = () => {
  const { sellerLogin } = useNursery();
  const [code, setCode] = useState('');
  const [err, setErr] = useState(false);

  return (
    <div className="min-h-[75vh] bg-[#F8FBF8] flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-[12px] border border-[#E4E8E5] shadow-md p-8 w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-bold text-2xl text-[#0F4229]">Green Heaven Seller Hub</h1>
          <p className="text-sm text-[#525368]">
            Protected seller access. Enter your authorized passcode to manage orders and inventory.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setErr(!sellerLogin(code));
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="pc" className="block text-xs font-semibold text-[#0F4229] mb-1.5">
              Authorized Seller Passcode
            </label>
            <input
              id="pc"
              type="password"
              autoFocus
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setErr(false);
              }}
              className="w-full border border-[#E4E8E5] rounded-[8px] px-3.5 py-2.5 text-base sm:text-sm text-[#0F4229] focus:outline-none focus:border-[#348E38]"
              placeholder="Enter seller passcode"
            />
            {err && (
              <p role="alert" className="text-xs text-[#C93B2B] font-medium mt-1.5">
                Incorrect passcode. Access denied.
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-[#348E38] hover:bg-[#2A742E] text-white font-semibold text-sm py-3 rounded-[8px] transition-colors"
          >
            Sign In to Seller Hub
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


