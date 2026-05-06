import React, { useState } from 'react'
import { IoIosArrowRoundBack } from "react-icons/io";
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { FaUtensils } from "react-icons/fa";
import axios from 'axios';
import { serverUrl } from '../App';
import { setMyShopData } from '../redux/ownerSlice';
import { ClipLoader } from 'react-spinners';

function CreateEditShop() {
    const navigate = useNavigate()
    const { myShopData } = useSelector(state => state.owner)
    const { currentCity,currentState,currentAddress } = useSelector(state => state.user)
    const [name,setName]=useState(myShopData?.name || "")
    const [address,setAddress]=useState(myShopData?.address || currentAddress)
    const [city,setCity]=useState(myShopData?.city || currentCity)
    const [state,setState]=useState(myShopData?.state || currentState)
    const [frontendImage,setFrontendImage]=useState(myShopData?.image || null)
    const [backendImage,setBackendImage]=useState(null)
    const [loading,setLoading]=useState(false)
    const dispatch=useDispatch()

    const handleImage=(e)=>{
      const file=e.target.files[0]
      setBackendImage(file)
      setFrontendImage(URL.createObjectURL(file))
    }

    const handleSubmit=async (e)=>{
      e.preventDefault()
      setLoading(true)
      try {
         const formData=new FormData()
         formData.append("name",name) 
         formData.append("city",city) 
         formData.append("state",state) 
         formData.append("address",address) 
         if(backendImage){
          formData.append("image",backendImage)
         }
         const result=await axios.post(`${serverUrl}/api/shop`,formData,{withCredentials:true})
         dispatch(setMyShopData(result.data))
         setLoading(false)
         navigate("/")
      } catch (error) {
          console.log(error)
          setLoading(false)
      }
    }

    return (
        <div className='form-shell'>
            <div className='form-card'>
                <div className='form-header'>
                    <div className='flex items-center gap-3 mb-4'>
                        <button className='icon-button' onClick={() => navigate("/")}><IoIosArrowRoundBack size={24} /></button>
                        <div>
                            <p className='eyebrow'>Restaurant profile</p>
                            <h1 className='!mb-0 !text-3xl'>{myShopData ? "Edit Shop" : "Add Shop"}</h1>
                        </div>
                    </div>
                    <div className='flex items-center gap-3 text-[var(--color-primary)]'>
                        <FaUtensils className='w-8 h-8' />
                        <p className='muted-copy mb-0'>Update visuals only while preserving your current shop data and flows.</p>
                    </div>
                </div>
                <form className='form-grid' onSubmit={handleSubmit}>
                    <div className='form-field'>
                        <label>Name</label>
                        <input type="text" placeholder='Enter shop name' onChange={(e)=>setName(e.target.value)} value={name} />
                    </div>
                    <div className='form-field'>
                        <label>Shop Image</label>
                        <input type="file" accept='image/*' onChange={handleImage} />
                        {frontendImage && <div className='mt-4'><img src={frontendImage} alt="" className='w-full h-48 object-cover rounded-[18px] border border-[var(--color-border)]'/></div>}
                    </div>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        <div className='form-field'>
                           <label>City</label>
                           <input type="text" placeholder='City' onChange={(e)=>setCity(e.target.value)} value={city}/> 
                        </div>
                        <div className='form-field'>
                            <label>State</label>
                            <input type="text" placeholder='State' onChange={(e)=>setState(e.target.value)} value={state}/> 
                        </div>
                    </div>
                    <div className='form-field'>
                        <label>Address</label>
                        <input type="text" placeholder='Enter shop address' onChange={(e)=>setAddress(e.target.value)} value={address}/> 
                    </div>
                    <button className='primary-button w-full' disabled={loading}>{loading?<ClipLoader size={20} color='white'/>:"Save"}</button>
                </form>
            </div>
        </div>
    )
}

export default CreateEditShop
