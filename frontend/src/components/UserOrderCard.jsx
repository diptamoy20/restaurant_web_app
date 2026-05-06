import axios from 'axios'
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { serverUrl } from '../App'

function UserOrderCard({ data }) {
    const navigate = useNavigate()
    const [selectedRating, setSelectedRating] = useState({})

    const formatDate = (dateString) => {
        const date = new Date(dateString)
        return date.toLocaleString('en-GB', {
            day: "2-digit",
            month: "short",
            year: "numeric"
        })
    }

    const handleRating = async (itemId, rating) => {
        try {
            await axios.post(`${serverUrl}/api/item/rating`, { itemId, rating }, { withCredentials: true })
            setSelectedRating(prev => ({
                ...prev, [itemId]: rating
            }))
        } catch (error) {
            console.log(error)
        }
    }

    return (
        <div className='order-card space-y-4'>
            <div className='order-card-header border-b border-[rgba(26,71,42,0.1)] pb-3'>
                <div>
                    <p className='font-semibold'>order #{data.id.slice(-6)}</p>
                    <p className='text-sm muted-copy'>Date: {formatDate(data.createdAt)}</p>
                </div>
                <div className='text-right'>
                    {data.paymentMethod == "cod" ? <p className='text-sm muted-copy'>{data.paymentMethod?.toUpperCase()}</p> : <p className='text-sm muted-copy font-semibold'>Payment: {data.payment ? "true" : "false"}</p>}
                    <p className='status-pill ml-auto'>{String(data.shopOrders?.[0].status || "").replaceAll("_"," ")}</p>
                </div>
            </div>

            {data.shopOrders.map((shopOrder, index) => (
                <div className='mini-card space-y-3' key={index}>
                    <p className='font-semibold text-[var(--color-primary-strong)]'>{shopOrder.shop.name}</p>

                    <div className='inline-items'>
                        {shopOrder.shopOrderItems.map((item, itemIndex) => (
                            <div key={itemIndex} className='inline-item-card'>
                                <img src={item.item.image} alt="" />
                                <p className='text-sm font-semibold mt-1'>{item.name}</p>
                                <p className='text-xs muted-copy'>Qty: {item.quantity} x Rs. {item.price}</p>

                                {shopOrder.status == "delivered" && <div className='flex space-x-1 mt-2'>
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button key={star} className={`text-lg ${selectedRating[item.item.id] >= star ? 'text-yellow-400' : 'text-gray-400'}`} onClick={() => handleRating(item.item.id,star)}>★</button>
                                    ))}
                                </div>}
                            </div>
                        ))}
                    </div>
                    <div className='order-card-footer border-t border-[rgba(26,71,42,0.1)] pt-2'>
                        <p className='font-semibold'>Subtotal: Rs. {shopOrder.subtotal}</p>
                        <span className='status-pill'>{String(shopOrder.status).replaceAll("_"," ")}</span>
                    </div>
                </div>
            ))}

            <div className='order-card-footer border-t border-[rgba(26,71,42,0.1)] pt-3'>
                <p className='font-semibold'>Total: Rs. {data.totalAmount}</p>
                <button className='primary-button !min-h-[2.8rem] !px-4 text-sm' onClick={() => navigate(`/track-order/${data.id}`)}>Track Order</button>
            </div>
        </div>
    )
}

export default UserOrderCard
