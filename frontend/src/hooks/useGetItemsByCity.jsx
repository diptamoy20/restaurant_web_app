import axios from 'axios'
import React, { useEffect } from 'react'
import { serverUrl } from '../App'
import { useDispatch, useSelector } from 'react-redux'
import { setItemsInMyCity } from '../redux/userSlice'

function useGetItemsByCity() {
    const dispatch=useDispatch()
    const {currentCity}=useSelector(state=>state.user)
  useEffect(()=>{
  if(!currentCity){
    dispatch(setItemsInMyCity([]))
    return
  }
  const fetchItems=async () => {
    try {
           const result=await axios.get(`${serverUrl}/api/item/city/${encodeURIComponent(currentCity)}`,{withCredentials:true})
            dispatch(setItemsInMyCity(result.data))
    } catch (error) {
        console.log(error)
    }
}
fetchItems()
 
  },[currentCity])
}

export default useGetItemsByCity
