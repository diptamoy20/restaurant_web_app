import axios from 'axios';
import React, { useState } from 'react'
import { MdPhone } from "react-icons/md";
import { serverUrl } from '../App';
import { useDispatch } from 'react-redux';
import { updateOrderStatus } from '../redux/userSlice';

function OwnerOrderCard({ data }) {
    const [availableBoys,setAvailableBoys]=useState([])
    const dispatch=useDispatch()

    const handleUpdateStatus=async (orderId,shopId,status) => {
        try {
            const normalizedStatus = status === "out of delivery" ? "out_of_delivery" : status
            const result=await axios.put(`${serverUrl}/api/order/shop-order/${data.shopOrders.id}/status`,{status: normalizedStatus},{withCredentials:true})
            dispatch(updateOrderStatus({orderId,shopId,status: normalizedStatus}))
            setAvailableBoys(result.data.availableBoys || [])
        } catch (error) {
            console.log(error)
        }
    }

    return (
        <div className='order-card space-y-4'>
            <div>
                <h2 className='text-lg font-semibold text-[var(--color-primary-strong)]'>{data.user.fullName}</h2>
                <p className='text-sm muted-copy'>{data.user.email}</p>
                <p className='flex items-center gap-2 text-sm muted-copy mt-1'><MdPhone /><span>{data.user.mobile}</span></p>
                {data.paymentMethod=="online"?<p className='gap-2 text-sm muted-copy'>payment: {data.payment?"true":"false"}</p>:<p className='gap-2 text-sm muted-copy'>Payment Method: {data.paymentMethod}</p>}
            </div>

            <div className='flex items-start flex-col gap-2 muted-copy text-sm'>
                <p>{data?.deliveryAddress?.text}</p>
                <p className='text-xs'>Lat: {data?.deliveryAddress.latitude} , Lon {data?.deliveryAddress.longitude}</p>
            </div>

            <div className='inline-items'>
                {data.shopOrders.shopOrderItems.map((item, index) => (
                    <div key={index} className='inline-item-card'>
                        <img src={item.item.image} alt="" />
                        <p className='text-sm font-semibold mt-1'>{item.name}</p>
                        <p className='text-xs muted-copy'>Qty: {item.quantity} x Rs. {item.price}</p>
                    </div>
                ))}
            </div>

            <div className='order-card-footer mt-auto pt-3 border-t border-[rgba(26,71,42,0.1)]'>
                <span className='text-sm'>status: <span className='font-semibold capitalize text-[var(--color-accent-strong)]'>{String(data.shopOrders.status).replaceAll("_"," ")}</span></span>
                <select className='rounded-md border px-3 py-1 text-sm focus:outline-none focus:ring-2 border-[var(--color-border)] text-[var(--color-primary)] bg-white' onChange={(e)=>handleUpdateStatus(data.id,data.shopOrders.shop.id,e.target.value)}>
                    <option value="">Change</option>
                    <option value="pending">Pending</option>
                    <option value="preparing">Preparing</option>
                    <option value="out of delivery">Out Of Delivery</option>
                </select>
            </div>

            {data.shopOrders.status=="out of delivery" &&
                <div className="mini-card mt-3 text-sm gap-4">
                    {data.shopOrders.assignedDeliveryBoy?<p>Assigned Delivery Boy:</p>:<p>Available Delivery Boys:</p>}
                    {availableBoys?.length>0?(
                        availableBoys.map((b,index)=>(
                            <div key={index} className='text-gray-800'>{b.fullName}-{b.mobile}</div>
                        ))
                    ):data.shopOrders.assignedDeliveryBoy?<div>{data.shopOrders.assignedDeliveryBoy.fullName}-{data.shopOrders.assignedDeliveryBoy.mobile}</div>:<div>Waiting for delivery boy to accept</div>}
                </div>}

            <div className='text-right font-bold text-[var(--color-primary-strong)] text-sm'>
                Total: Rs. {data.shopOrders.subtotal}
            </div>
        </div>
    )
}

export default OwnerOrderCard
