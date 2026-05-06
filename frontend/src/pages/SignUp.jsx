import React, { useState } from 'react'
import { FaRegEye, FaRegEyeSlash } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { useNavigate } from 'react-router-dom';
import axios from "axios"
import { serverUrl } from '../App';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../../firebase';
import { ClipLoader } from "react-spinners"
import { useDispatch } from 'react-redux';
import { setUserData } from '../redux/userSlice';
import projectLogo from "../assets/project-logo.svg"

function SignUp() {
    const [showPassword, setShowPassword] = useState(false)
    const [role, setRole] = useState("user")
    const navigate=useNavigate()
    const [fullName,setFullName]=useState("")
    const [email,setEmail]=useState("")
    const [password,setPassword]=useState("")
    const [mobile,setMobile]=useState("")
    const [err,setErr]=useState("")
    const [loading,setLoading]=useState(false)
    const dispatch=useDispatch()

    const handleSignUp=async () => {
        setLoading(true)
        try {
            const result=await axios.post(`${serverUrl}/api/auth/signup`,{ fullName,email,password,mobile,role },{withCredentials:true})
            dispatch(setUserData(result.data))
            setErr("")
            setLoading(false)
        } catch (error) {
            setErr(error?.response?.data?.message)
            setLoading(false)
        }
    }

    const handleGoogleAuth=async () => {
        if(!mobile){
          return setErr("mobile no is required")
        }
        const provider=new GoogleAuthProvider()
        const result=await signInWithPopup(auth,provider)
        try {
          const {data}=await axios.post(`${serverUrl}/api/auth/google`,{
              fullName:result.user.displayName,
              email:result.user.email,
              role,
              mobile
          },{withCredentials:true})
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
                        <span className='brand-mark'><img src={projectLogo} alt="Vingo logo" /></span>
                        <div>
                            <p className='eyebrow'>Curated delivery</p>
                            <h1 className='!mb-1 !text-3xl'>Create your account</h1>
                        </div>
                    </div>
                    <p className='muted-copy mb-0'>Set up your account and keep all existing functionality intact in the new visual system.</p>
                </div>

                <div className='form-grid'>
                    <div className='form-field'>
                        <label htmlFor="fullName">Full Name</label>
                        <input type="text" placeholder='Enter your full name' onChange={(e)=>setFullName(e.target.value)} value={fullName} required/>
                    </div>
                    <div className='form-field'>
                        <label htmlFor="email">Email</label>
                        <input type="email" placeholder='Enter your email' onChange={(e)=>setEmail(e.target.value)} value={email} required/>
                    </div>
                    <div className='form-field'>
                        <label htmlFor="mobile">Mobile</label>
                        <input type="text" placeholder='Enter your mobile number' onChange={(e)=>setMobile(e.target.value)} value={mobile} required/>
                    </div>
                    <div className='form-field'>
                        <label htmlFor="password">Password</label>
                        <div className='password-wrap'>
                            <input type={`${showPassword ? "text" : "password"}`} placeholder='Enter your password' onChange={(e)=>setPassword(e.target.value)} value={password} required/>
                            <button onClick={() => setShowPassword(prev => !prev)}>{!showPassword ? <FaRegEye /> : <FaRegEyeSlash />}</button>
                        </div>
                    </div>
                    <div className='form-field'>
                        <label htmlFor="role">Role</label>
                        <div className='segmented-grid'>
                            {["user", "owner", "deliveryBoy"].map((r) => (
                                <button key={r} className={`segmented-option ${role==r?"active":""}`} onClick={()=>setRole(r)}>
                                    {r}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button className='primary-button w-full' onClick={handleSignUp} disabled={loading}>
                        {loading?<ClipLoader size={20} color='white'/>:"Sign Up"}
                    </button>
                    {err && <p className='error-text'>*{err}</p>}
                    <button className='secondary-button w-full' onClick={handleGoogleAuth}>
                        <FcGoogle size={20}/>
                        <span>Sign up with Google</span>
                    </button>
                    <p className='form-note cursor-pointer' onClick={()=>navigate("/signin")}>Already have an account? <span className='text-[var(--color-primary)] font-semibold'>Sign In</span></p>
                </div>
            </div>
        </div>
    )
}

export default SignUp
