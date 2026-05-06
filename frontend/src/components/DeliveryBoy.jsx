import React, { useEffect, useState } from 'react'
import Nav from './Nav'
import { useSelector } from 'react-redux'
import axios from 'axios'
import { serverUrl } from '../App'
import DeliveryBoyTracking from './DeliveryBoyTracking'
import { ClipLoader } from 'react-spinners'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getSocket } from '../lib/socket'

function DeliveryBoy() {
  const {userData}=useSelector(state=>state.user)
  const [currentOrder,setCurrentOrder]=useState()
  const [showOtpBox,setShowOtpBox]=useState(false)
  const [availableAssignments,setAvailableAssignments]=useState(null)
  const [otp,setOtp]=useState("")
  const [todayDeliveries,setTodayDeliveries]=useState([])
  const [deliveryBoyLocation,setDeliveryBoyLocation]=useState(null)
  const [loading,setLoading]=useState(false)
  const [message,setMessage]=useState("")

  useEffect(()=>{
    const socket = getSocket()
    if(!socket || userData.role!=="deliveryBoy") return
    let watchId
    if(navigator.geolocation){
      watchId=navigator.geolocation.watchPosition((position)=>{
          const latitude=position.coords.latitude
          const longitude=position.coords.longitude
          setDeliveryBoyLocation({lat:latitude,lon:longitude})
          socket.emit('updateLocation',{ latitude, longitude, userId:userData.id })
        }),
        (error)=>{ console.log(error) },
        { enableHighAccuracy:true }
    }

    return ()=>{ if(watchId)navigator.geolocation.clearWatch(watchId) }
  },[userData])

  const ratePerDelivery=50
  const totalEarning=todayDeliveries.reduce((sum,d)=>sum + d.count*ratePerDelivery,0)

  const getAssignments=async () => {
    try {
      const result=await axios.get(`${serverUrl}/api/order/assignments`,{withCredentials:true})
      setAvailableAssignments(result.data)
    } catch (error) {
      console.log(error)
    }
  }

  const getCurrentOrder=async () => {
    try {
      const result=await axios.get(`${serverUrl}/api/order/current-order`,{withCredentials:true})
      setCurrentOrder(result.data)
    } catch (error) {
      console.log(error)
    }
  }

  const acceptOrder=async (assignmentId) => {
    try {
      await axios.post(`${serverUrl}/api/order/assignment/${assignmentId}/accept`,{}, {withCredentials:true})
      await getCurrentOrder()
    } catch (error) {
      console.log(error)
    }
  }

  useEffect(()=>{
    const socket = getSocket()
    if(!socket) return
    socket.on('newAssignment',(data)=>{
      setAvailableAssignments(prev=>([...prev,data]))
    })
    return ()=>{ socket.off('newAssignment') }
  },[])
  
  const sendOtp=async () => {
    setShowOtpBox(true)
  }

  const verifyOtp=async () => {
    setMessage("")
    try {
      const result=await axios.post(`${serverUrl}/api/order/shop-order/${currentOrder.shopOrder.id}/verify-otp`,{ otp },{withCredentials:true})
      setMessage(result.data.message)
      location.reload()
    } catch (error) {
      console.log(error)
    }
  }

  const handleTodayDeliveries=async () => {
    try {
      const result=await axios.get(`${serverUrl}/api/order/today-deliveries`,{withCredentials:true})
      setTodayDeliveries(result.data)
    } catch (error) {
      console.log(error)
    }
  }
 
  useEffect(()=>{
    if(!userData) return
    getAssignments()
    getCurrentOrder()
    handleTodayDeliveries()
  },[userData])

  return (
    <div className='app-page'>
      <Nav/>
      <div className='page-shell section-stack'>
        <div className='dashboard-card text-center'>
          <p className='eyebrow'>Delivery dashboard</p>
          <h1 className='!text-3xl !mb-2'>Welcome, {userData.fullName}</h1>
          <p className='muted-copy mb-0'><span className='font-semibold'>Latitude:</span> {deliveryBoyLocation?.lat}, <span className='font-semibold'>Longitude:</span> {deliveryBoyLocation?.lon}</p>
        </div>

        <div className='dashboard-card'>
          <h2 className='text-lg font-bold mb-3'>Today Deliveries</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={todayDeliveries}>
              <CartesianGrid strokeDasharray="3 3"/>
              <XAxis dataKey="hour" tickFormatter={(h)=>`${h}:00`}/>
              <YAxis allowDecimals={false}/>
              <Tooltip formatter={(value)=>[value,"orders"]} labelFormatter={label=>`${label}:00`}/>
              <Bar dataKey="count" fill='#d4a853'/>
            </BarChart>
          </ResponsiveContainer>

          <div className='surface-card max-w-sm mx-auto mt-6 p-6 text-center'>
            <h1 className='text-xl font-semibold text-[var(--color-primary-strong)] mb-2'>Today's Earning</h1>
            <span className='text-3xl font-bold text-green-600'>Rs. {totalEarning}</span>
          </div>
        </div>

        {!currentOrder && <div className='dashboard-card'>
          <h1 className='text-lg font-bold mb-4'>Available Orders</h1>
          <div className='space-y-4'>
            {availableAssignments?.length>0 ? availableAssignments.map((a,index)=>(
              <div className='mini-card flex justify-between items-center' key={index}>
                <div>
                  <p className='text-sm font-semibold text-[var(--color-primary-strong)]'>{a?.shopName}</p>
                  <p className='text-sm muted-copy'><span className='font-semibold'>Delivery Address:</span> {a?.deliveryAddress.text}</p>
                  <p className='text-xs muted-copy'>{a.items.length} items | {a.subtotal}</p>
                </div>
                <button className='primary-button !min-h-[2.6rem] !px-4' onClick={()=>acceptOrder(a.assignmentId)}>Accept</button>
              </div>
            )):<p className='muted-copy text-sm'>No available orders.</p>}
          </div>
        </div>}

        {currentOrder && <div className='dashboard-card'>
          <h2 className='text-lg font-bold mb-3'>Current Order</h2>
          <div className='mini-card mb-3'>
            <p className='font-semibold text-sm text-[var(--color-primary-strong)]'>{currentOrder?.shopOrder.shop.name}</p>
            <p className='text-sm muted-copy'>{currentOrder.deliveryAddress.text}</p>
            <p className='text-xs muted-copy'>{currentOrder.shopOrder.shopOrderItems.length} items | {currentOrder.shopOrder.subtotal}</p>
          </div>

          <DeliveryBoyTracking data={{ 
            deliveryBoyLocation:deliveryBoyLocation || {
                  lat: userData.locationLat,
                  lon: userData.locationLon
            },
            customerLocation: {
              lat: currentOrder.deliveryAddress.latitude,
              lon: currentOrder.deliveryAddress.longitude
            }}} />

          {!showOtpBox ? <button className='primary-button w-full mt-4' onClick={sendOtp} disabled={loading}>
            {loading?<ClipLoader size={20} color='white'/> :"Mark As Delivered"}
          </button>:<div className='mini-card mt-4'>
            <p className='text-sm font-semibold mb-2'>Enter OTP sent to <span className='text-[var(--color-accent-strong)]'>{currentOrder.user.fullName}</span></p>
            <input type="text" className='w-full border border-[var(--color-border)] px-3 py-2 rounded-lg mb-3 focus:outline-none' placeholder='Enter OTP' onChange={(e)=>setOtp(e.target.value)} value={otp}/>
            {message && <p className='text-center text-green-600 text-xl mb-4'>{message}</p>}
            <button className="primary-button w-full" onClick={verifyOtp}>Submit OTP</button>
          </div>}
        </div>}
      </div>
    </div>
  )
}

export default DeliveryBoy
