import axios from 'axios'
import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { serverUrl } from '../App'
import { IoIosArrowRoundBack } from "react-icons/io";
import DeliveryBoyTracking from '../components/DeliveryBoyTracking'
import { getSocket } from '../lib/socket'

function TrackOrderPage() {
    const { orderId } = useParams()
    const [currentOrder, setCurrentOrder] = useState() 
    const navigate = useNavigate()
    const [liveLocations,setLiveLocations]=useState({})

    const handleGetOrder = async () => {
        try {
            const result = await axios.get(`${serverUrl}/api/order/${orderId}`, { withCredentials: true })
            setCurrentOrder(result.data)
        } catch (error) {
            console.log(error)
        }
    }

    useEffect(()=>{
      const socket = getSocket()
      if(!socket) return
      socket.on('updateDeliveryLocation',({deliveryBoyId,latitude,longitude})=>{
        setLiveLocations(prev=>({
          ...prev,
          [deliveryBoyId]:{lat:latitude,lon:longitude}
        }))
      })
      return ()=>socket.off('updateDeliveryLocation')
    },[])

    useEffect(() => {
        handleGetOrder()
    }, [orderId])

    return (
        <div className='app-page'>
            <div className='page-shell section-stack'>
                <div className='section-heading'>
                    <div className='flex items-center gap-3'>
                        <button className='icon-button' onClick={() => navigate("/")}><IoIosArrowRoundBack size={24} /></button>
                        <div>
                            <p className='eyebrow'>Live delivery</p>
                            <h1 className='!text-3xl !mb-0'>Track Order</h1>
                        </div>
                    </div>
                </div>
                {currentOrder?.shopOrders?.map((shopOrder,index)=>(
                  <div className='order-card space-y-4' key={index}>
                    <div>
                      <p className='text-lg font-bold mb-2 text-[var(--color-primary-strong)]'>{shopOrder.shop.name}</p>
                      <p className='font-semibold'><span>Items:</span> {shopOrder.shopOrderItems?.map(i=>i.name).join(",")}</p>
                      <p><span className='font-semibold'>Subtotal:</span> Rs. {shopOrder.subtotal}</p>
                      <p className='mt-6'><span className='font-semibold'>Delivery address:</span> {currentOrder.deliveryAddress?.text}</p>
                    </div>
                    {shopOrder.status!="delivered"?<>
                      {shopOrder.assignedDeliveryBoy?
                        <div className='text-sm muted-copy'>
                          <p className='font-semibold text-[var(--color-copy)]'><span>Delivery Boy Name:</span> {shopOrder.assignedDeliveryBoy.fullName}</p>
                          <p className='font-semibold text-[var(--color-copy)]'><span>Delivery Boy contact No.:</span> {shopOrder.assignedDeliveryBoy.mobile}</p>
                        </div>:<p className='font-semibold'>Delivery boy is not assigned yet.</p>}
                    </>:<p className='text-green-600 font-semibold text-lg'>Delivered</p>}

                    {(shopOrder.assignedDeliveryBoy && shopOrder.status !== "delivered") && (
                      <DeliveryBoyTracking data={{
                        deliveryBoyLocation:liveLocations[shopOrder.assignedDeliveryBoy.id] || {
                          lat: shopOrder.assignedDeliveryBoy.locationLat,
                          lon: shopOrder.assignedDeliveryBoy.locationLon
                        },
                        customerLocation: {
                          lat: currentOrder.deliveryAddress.latitude,
                          lon: currentOrder.deliveryAddress.longitude
                        }
                      }} />
                    )}
                  </div>
                ))}
            </div>
        </div>
    )
}

export default TrackOrderPage
