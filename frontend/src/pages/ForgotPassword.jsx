import axios from 'axios';
import React, { useState } from 'react'
import { IoIosArrowRoundBack } from "react-icons/io";
import { useNavigate } from 'react-router-dom';
import { serverUrl } from '../App';
import { ClipLoader } from 'react-spinners';

function ForgotPassword() {
  const [step, setStep] = useState(1)
  const [email,setEmail]=useState("")
  const [otp,setOtp]=useState("")
  const [newPassword,setNewPassword]=useState("")
  const [confirmPassword,setConfirmPassword]=useState("")
  const [err,setErr]=useState("")
  const navigate=useNavigate()
  const [loading,setLoading]=useState(false)

  const handleSendOtp=async () => {
    setLoading(true)
    try {
      await axios.post(`${serverUrl}/api/auth/send-otp`,{email},{withCredentials:true})
      setErr("")
      setStep(2)
      setLoading(false)
    } catch (error) {
       setErr(error.response.data.message)
       setLoading(false)
    }
  }

  const handleVerifyOtp=async () => {
    setLoading(true)
    try {
      await axios.post(`${serverUrl}/api/auth/verify-otp`,{email,otp},{withCredentials:true})
      setErr("")
      setStep(3)
      setLoading(false)
    } catch (error) {
        setErr(error?.response?.data?.message)
        setLoading(false)
    }
  }

  const handleResetPassword=async () => {
    if(newPassword!=confirmPassword){
      return null
    }
    setLoading(true)
    try {
      await axios.post(`${serverUrl}/api/auth/reset-password`,{email,newPassword},{withCredentials:true})
      setErr("")
      setLoading(false)
      navigate("/signin")
    } catch (error) {
      setErr(error?.response?.data?.message)
      setLoading(false)
    }
  }

  return (
    <div className='auth-shell'>
      <div className='auth-card'>
        <div className='flex items-center gap-4 mb-4'>
          <button className='icon-button' onClick={()=>navigate("/signin")}><IoIosArrowRoundBack size={24} /></button>
          <h1 className='!text-2xl !mb-0'>Forgot Password</h1>
        </div>
        {step == 1 &&
          <div className='form-grid'>
            <div className='form-field'>
              <label htmlFor="email">Email</label>
              <input type="email" placeholder='Enter your email' onChange={(e)=>setEmail(e.target.value)} value={email} required/>
            </div>
            <button className='primary-button w-full' onClick={handleSendOtp} disabled={loading}>
              {loading?<ClipLoader size={20} color='white'/>:"Send OTP"}
            </button>
            {err && <p className='error-text'>*{err}</p>}
          </div>}

        {step == 2 &&
          <div className='form-grid'>
            <div className='form-field'>
              <label htmlFor="otp">OTP</label>
              <input type="text" placeholder='Enter OTP' onChange={(e)=>setOtp(e.target.value)} value={otp} required/>
            </div>
            <button className='primary-button w-full' onClick={handleVerifyOtp} disabled={loading}>
              {loading?<ClipLoader size={20} color='white'/>:"Verify"}
            </button>
            {err && <p className='error-text'>*{err}</p>}
          </div>}

        {step == 3 &&
          <div className='form-grid'>
            <div className='form-field'>
              <label htmlFor="newPassword">New Password</label>
              <input type="password" placeholder='Enter new password' onChange={(e)=>setNewPassword(e.target.value)} value={newPassword}/>
            </div>
            <div className='form-field'>
              <label htmlFor="ConfirmPassword">Confirm Password</label>
              <input type="password" placeholder='Confirm password' onChange={(e)=>setConfirmPassword(e.target.value)} value={confirmPassword} required/>
            </div>
            <button className='primary-button w-full' onClick={handleResetPassword} disabled={loading}>
              {loading?<ClipLoader size={20} color='white'/>:"Reset Password"}
            </button>
            {err && <p className='error-text'>*{err}</p>}
          </div>}
      </div>
    </div>
  )
}

export default ForgotPassword
