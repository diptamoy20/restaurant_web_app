import React from 'react'
import { FaMinus, FaPlus } from "react-icons/fa";
import { CiTrash } from "react-icons/ci";
import { useDispatch } from 'react-redux';
import { removeCartItem, updateQuantity } from '../redux/userSlice';

function CartItemCard({data}) {
    const dispatch=useDispatch()
    const handleIncrease=(id,currentQty)=>{
       dispatch(updateQuantity({id,quantity:currentQty+1}))
    }
    const handleDecrease=(id,currentQty)=>{
      if(currentQty>1){
        dispatch(updateQuantity({id,quantity:currentQty-1}))
      }
    }
  return (
    <div className='cart-item-card'>
      <div className='cart-item-main'>
        <img src={data.image} alt="" className='cart-item-thumb'/>
        <div>
            <h1 className='font-medium text-[var(--color-primary-strong)]'>{data.name}</h1>
            <p className='text-sm muted-copy'>Rs. {data.price} x {data.quantity}</p>
            <p className="font-bold text-[var(--color-primary-strong)]">Rs. {data.price*data.quantity}</p>
        </div>
      </div>
      <div className='flex items-center gap-3'>
        <button className='icon-button' onClick={()=>handleDecrease(data.id,data.quantity)}>
          <FaMinus size={12}/>
        </button>
        <span>{data.quantity}</span>
        <button className='icon-button'  onClick={()=>handleIncrease(data.id,data.quantity)}>
          <FaPlus size={12}/>
        </button>
        <button className="danger-button !h-[2.8rem] !w-[2.8rem] !min-w-[2.8rem] !p-0" onClick={()=>dispatch(removeCartItem(data.id))}>
          <CiTrash size={18}/>
        </button>
      </div>
    </div>
  )
}

export default CartItemCard
