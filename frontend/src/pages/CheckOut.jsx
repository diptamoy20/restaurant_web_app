import React, { useEffect, useState } from 'react'
import { IoIosArrowRoundBack } from "react-icons/io";
import { IoLocationSharp, IoSearchOutline } from "react-icons/io5";
import { TbCurrentLocation } from "react-icons/tb";
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import { useDispatch, useSelector } from 'react-redux';
import "leaflet/dist/leaflet.css"
import { setAddress, setLocation } from '../redux/mapSlice';
import { MdDeliveryDining } from "react-icons/md";
import { FaCreditCard } from "react-icons/fa";
import axios from 'axios';
import { FaMobileScreenButton } from "react-icons/fa6";
import { useNavigate } from 'react-router-dom';
import { serverUrl } from '../App';
import { addMyOrder } from '../redux/userSlice';

function RecenterMap({ location }) {
  if (location.lat && location.lon) {
    const map = useMap()
    map.setView([location.lat, location.lon], 16, { animate: true })
  }
  return null
}

function CheckOut() {
  const { location, address } = useSelector(state => state.map)
  const { cartItems ,totalAmount,userData} = useSelector(state => state.user)
  const [addressInput, setAddressInput] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("cod")
  const navigate=useNavigate()
  const dispatch = useDispatch()
  const apiKey = import.meta.env.VITE_GEOAPIKEY
  const deliveryFee=totalAmount>500?0:40
  const AmountWithDeliveryFee=totalAmount+deliveryFee

  const onDragEnd = (e) => {
    const { lat, lng } = e.target._latlng
    dispatch(setLocation({ lat, lon: lng }))
    getAddressByLatLng(lat, lng)
  }

  const getCurrentLocation = () => {
    const latitude=userData.locationLat
    const longitude=userData.locationLon
    dispatch(setLocation({ lat: latitude, lon: longitude }))
    getAddressByLatLng(latitude, longitude)
  }

  const getAddressByLatLng = async (lat, lng) => {
    try {
      const result = await axios.get(`https://api.geoapify.com/v1/geocode/reverse?lat=${lat}&lon=${lng}&format=json&apiKey=${apiKey}`)
      dispatch(setAddress(result?.data?.results[0].address_line2))
    } catch (error) {
      console.log(error)
    }
  }

  const getLatLngByAddress = async () => {
    try {
      const result = await axios.get(`https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(addressInput)}&apiKey=${apiKey}`)
      const { lat, lon } = result.data.features[0].properties
      dispatch(setLocation({ lat, lon }))
    } catch (error) {
      console.log(error)
    }
  }

  const handlePlaceOrder=async () => {
    try {
      const result=await axios.post(`${serverUrl}/api/order/place`,{
        paymentMethod,
        deliveryAddress:{
          text:addressInput,
          latitude:location.lat,
          longitude:location.lon
        },
        totalAmount:AmountWithDeliveryFee,
        cartItems: cartItems.map((item)=>({
          ...item,
          shop: item.shopId || item.shop
        }))
      },{withCredentials:true})

      if(paymentMethod=="cod"){
        dispatch(addMyOrder(result.data))
        navigate("/order-placed")
      }else{
        const orderId=result.data.orderId
        const razorOrder=result.data.razorOrder
        openRazorpayWindow(orderId,razorOrder)
      }
    } catch (error) {
      console.log(error)
    }
  }

  const openRazorpayWindow=(orderId,razorOrder)=>{
    const options={
      key:import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount:razorOrder.amount,
      currency:'INR',
      name:"Vingo",
      description:"Food Delivery Website",
      order_id:razorOrder.id,
      handler:async function (response) {
        try {
          const result=await axios.post(`${serverUrl}/api/order/verify-payment`,{
            razorpay_payment_id:response.razorpay_payment_id,
            orderId
          },{withCredentials:true})
          dispatch(addMyOrder(result.data))
          navigate("/order-placed")
        } catch (error) {
          console.log(error)
        }
      }
    }

    const rzp=new window.Razorpay(options)
    rzp.open()
  }

  useEffect(() => {
    setAddressInput(address)
  }, [address])

  return (
    <div className='app-page'>
      <div className='page-shell'>
        <div className='section-heading'>
          <div className='flex items-center gap-3'>
            <button className='icon-button' onClick={() => navigate("/")}><IoIosArrowRoundBack size={24} /></button>
            <div>
              <p className='eyebrow'>Final step</p>
              <h1 className='!text-3xl !mb-0'>Checkout</h1>
            </div>
          </div>
        </div>

        <div className='checkout-layout'>
          <div className='stack-list'>
            <section className='map-card'>
              <h2 className='text-lg font-semibold mb-3 flex items-center gap-2'><IoLocationSharp className='text-[var(--color-accent-strong)]' /> Delivery Location</h2>
              <div className='flex gap-2 mb-3'>
                <input type="text" className='flex-1 rounded-[14px] border border-[var(--color-border)] p-3 text-sm focus:outline-none' placeholder='Enter your delivery address...' value={addressInput} onChange={(e) => setAddressInput(e.target.value)} />
                <button className='primary-button !min-h-[3rem] !px-3' onClick={getLatLngByAddress}><IoSearchOutline size={17} /></button>
                <button className='secondary-button !min-h-[3rem] !px-3' onClick={getCurrentLocation}><TbCurrentLocation size={17} /></button>
              </div>
              <div className='map-shell'>
                <div className='h-64 w-full flex items-center justify-center'>
                  <MapContainer className={"w-full h-full"} center={[location?.lat, location?.lon]} zoom={16}>
                    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <RecenterMap location={location} />
                    <Marker position={[location?.lat, location?.lon]} draggable eventHandlers={{ dragend: onDragEnd }} />
                  </MapContainer>
                </div>
              </div>
            </section>

            <section className='map-card'>
              <h2 className='text-lg font-semibold mb-3'>Payment Method</h2>
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <div className={`payment-option cursor-pointer ${paymentMethod === "cod" ? "active" : ""}`} onClick={() => setPaymentMethod("cod")}>
                  <span className='payment-icon'><MdDeliveryDining className='text-xl' /></span>
                  <div>
                    <p className='font-medium text-[var(--color-primary-strong)]'>Cash On Delivery</p>
                    <p className='text-xs muted-copy'>Pay when your food arrives</p>
                  </div>
                </div>
                <div className={`payment-option cursor-pointer ${paymentMethod === "online" ? "active" : ""}`} onClick={() => setPaymentMethod("online")}>
                  <span className='payment-icon'><FaMobileScreenButton className='text-lg' /></span>
                  <span className='payment-icon'><FaCreditCard className='text-lg' /></span>
                  <div>
                    <p className='font-medium text-[var(--color-primary-strong)]'>UPI / Credit / Debit Card</p>
                    <p className='text-xs muted-copy'>Pay securely online</p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <section className='summary-card'>
            <h2 className='text-lg font-semibold mb-3'>Order Summary</h2>
            <div className='summary-rows'>
              {cartItems.map((item,index)=>(
                <div key={index} className='summary-row text-sm'>
                  <span>{item.name} x {item.quantity}</span>
                  <span>Rs. {item.price*item.quantity}</span>
                </div>
              ))}
              <div className='summary-row'>
                <span>Subtotal</span>
                <span>Rs. {totalAmount}</span>
              </div>
              <div className='summary-row'>
                <span>Delivery Fee</span>
                <span>{deliveryFee==0?"Free":`Rs. ${deliveryFee}`}</span>
              </div>
              <div className='summary-row total'>
                <span>Total</span>
                <strong>Rs. {AmountWithDeliveryFee}</strong>
              </div>
            </div>
            <button className='primary-button w-full mt-4' onClick={handlePlaceOrder}>{paymentMethod=="cod"?"Place Order":"Pay & Place Order"}</button>
          </section>
        </div>
      </div>
    </div>
  )
}

export default CheckOut
