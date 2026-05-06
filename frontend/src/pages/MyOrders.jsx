import React, { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { IoIosArrowRoundBack } from "react-icons/io";
import { useNavigate } from 'react-router-dom';
import UserOrderCard from '../components/UserOrderCard';
import OwnerOrderCard from '../components/OwnerOrderCard';
import { setMyOrders, updateRealtimeOrderStatus } from '../redux/userSlice';
import { getSocket } from '../lib/socket';

function MyOrders() {
  const { userData, myOrders } = useSelector(state => state.user)
  const navigate = useNavigate()
  const dispatch=useDispatch()

  useEffect(()=>{
    const socket = getSocket()
    if(!socket || !userData) return
    socket?.on('newOrder',(data)=>{
      if(userData.role === "owner"){
        dispatch(setMyOrders([data,...myOrders]))
      }
    })

    socket?.on('orderStatusUpdate',({shopOrderId,status})=>{
      const order = myOrders.find((entry)=>Array.isArray(entry.shopOrders) && entry.shopOrders.some((shopOrder)=>shopOrder.id === shopOrderId))
      if(order){
        const shopOrder = order.shopOrders.find((entry)=>entry.id === shopOrderId)
        if(shopOrder){
          dispatch(updateRealtimeOrderStatus({orderId: order.id, shopId: shopOrder.shop.id, status}))
        }
      }
    })

    return ()=>{
      socket?.off('newOrder')
      socket?.off('orderStatusUpdate')
    }
  },[userData, myOrders])

  return (
    <div className='app-page'>
      <div className='page-shell'>
        <div className='section-heading'>
          <div className='flex items-center gap-3'>
            <button className='icon-button' onClick={() => navigate("/")}><IoIosArrowRoundBack size={24} /></button>
            <div>
              <p className='eyebrow'>Order history</p>
              <h1 className='!text-3xl !mb-0'>My Orders</h1>
            </div>
          </div>
        </div>
        <div className='stack-list'>
          {myOrders?.map((order,index)=>(
            userData.role=="user" ? <UserOrderCard data={order} key={index}/> : userData.role=="owner"? <OwnerOrderCard data={order} key={index}/> : null
          ))}
        </div>
      </div>
    </div>
  )
}

export default MyOrders
