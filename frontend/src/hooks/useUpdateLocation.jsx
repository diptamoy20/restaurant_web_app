import axios from 'axios'
import React, { useEffect } from 'react'
import { serverUrl } from '../App'
import { useSelector } from 'react-redux'

function useUpdateLocation() {
    const {userData}=useSelector(state=>state.user)
 
    useEffect(()=>{
if(!userData) return
const updateLocation=async (lat,lon) => {
    const result=await axios.put(`${serverUrl}/api/user/location`,{lat,lon},{withCredentials:true})
    console.log(result.data)
}

const watchId = navigator.geolocation.watchPosition((pos)=>{
    updateLocation(pos.coords.latitude,pos.coords.longitude)
})
return ()=>{
  if(watchId){
    navigator.geolocation.clearWatch(watchId)
  }
}
    },[userData])
}

export default useUpdateLocation
