import React from 'react'
import { FaCircleCheck } from "react-icons/fa6";
import { useNavigate } from 'react-router-dom';

function OrderPlaced() {
    const navigate=useNavigate()
  return (
    <div className='success-shell'>
      <div className='success-card surface-card'>
        <FaCircleCheck className='text-green-600 text-6xl mb-4 mx-auto'/>
        <p className='eyebrow'>Order confirmed</p>
        <h1 className='text-3xl font-bold mb-2'>Order Placed!</h1>
        <p className='muted-copy max-w-md mx-auto mb-6'>Thank you for your purchase. Your order is being prepared and you can track its status from the orders section.</p>
        <button className='primary-button' onClick={()=>navigate("/my-orders")}>Back to My Orders</button>
      </div>
    </div>
  )
}

export default OrderPlaced
