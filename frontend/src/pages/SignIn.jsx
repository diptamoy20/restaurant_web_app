import React, { useState } from 'react'
import { FaRegEye, FaRegEyeSlash } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { useNavigate } from 'react-router-dom';
import axios from "axios"
import { serverUrl } from '../App';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../../firebase';
import { ClipLoader } from 'react-spinners';
import { useDispatch } from 'react-redux';
import { setUserData } from '../redux/userSlice';
import projectLogo from "../assets/project-logo.svg"

function SignIn() {
    const [showPassword, setShowPassword] = useState(false)
    const navigate=useNavigate()
    const [email,setEmail]=useState("")
    const [password,setPassword]=useState("")
    const [err,setErr]=useState("")
    const [loading,setLoading]=useState(false)
    const dispatch=useDispatch()

    const handleSignIn=async () => {
        setLoading(true)
        try {
            const result=await axios.post(`${serverUrl}/api/auth/signin`,{ email,password },{withCredentials:true})
            dispatch(setUserData(result.data))
            setErr("")
            setLoading(false)
        } catch (error) {
           setErr(error?.response?.data?.message)
           setLoading(false)
        }
     }

     const handleGoogleAuth=async () => {
        const provider=new GoogleAuthProvider()
        const result=await signInWithPopup(auth,provider)
        try {
          const {data}=await axios.post(`${serverUrl}/api/auth/google`,{ email:result.user.email },{withCredentials:true})
          dispatch(setUserData(data))
        } catch (error) {
          console.log(error)
        }
    }

    return (
        <div className='auth-shell'>
            <div className='auth-card'>
                <div className='auth-header'>
                    <div className='auth-logo'>
                        <span className='brand-mark'><img src={projectLogo} alt="logo" /></span>
                        <div>
                            <p className='eyebrow'>Curated delivery</p>
                            <h1 className='!mb-1 !text-3xl'>Foodyply</h1>
                        </div>
                    </div>
                    <p className='muted-copy mb-0'>Sign in to continue with a calmer premium food experience.</p>
                </div>

                <div className='form-grid'>
                    <div className='form-field'>
                        <label htmlFor="email">Email</label>
                        <input type="email" placeholder='Enter your email' onChange={(e)=>setEmail(e.target.value)} value={email} required/>
                    </div>

                    <div className='form-field'>
                        <label htmlFor="password">Password</label>
                        <div className='password-wrap'>
                            <input type={`${showPassword ? "text" : "password"}`} placeholder='Enter your password' onChange={(e)=>setPassword(e.target.value)} value={password} required/>
                            <button onClick={() => setShowPassword(prev => !prev)}>{!showPassword ? <FaRegEye /> : <FaRegEyeSlash />}</button>
                        </div>
                    </div>

                    <button className='text-left text-[var(--color-primary)] font-semibold' onClick={()=>navigate("/forgot-password")}>
                        Forgot Password
                    </button>

                    <button className='primary-button w-full' onClick={handleSignIn} disabled={loading}>
                        {loading?<ClipLoader size={20} color='white'/>:"Sign In"}
                    </button>
                    {err && <p className='error-text'>*{err}</p>}

                    <button className='secondary-button w-full' onClick={handleGoogleAuth}>
                        <FcGoogle size={20}/>
                        <span>Sign In with Google</span>
                    </button>
                    <p className='form-note cursor-pointer' onClick={()=>navigate("/signup")}>Want to create a new account? <span className='text-[var(--color-primary)] font-semibold'>Sign Up</span></p>
                </div>
            </div>
        </div>
    )
}

export default SignIn
