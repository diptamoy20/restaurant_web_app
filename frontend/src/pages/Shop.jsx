import axios from 'axios'
import React, { useEffect, useState } from 'react'
import { serverUrl } from '../App'
import { useNavigate, useParams } from 'react-router-dom'
import { FaStore, FaLocationDot, FaUtensils, FaArrowLeft } from "react-icons/fa6";
import FoodCard from '../components/FoodCard';

function Shop() {
    const {shopId}=useParams()
    const [items,setItems]=useState([])
    const [shop,setShop]=useState([])
    const navigate=useNavigate()
    const handleShop=async () => {
        try {
           const result=await axios.get(`${serverUrl}/api/item/shop/${shopId}`,{withCredentials:true}) 
           setShop(result.data.shop)
           setItems(result.data.items)
        } catch (error) {
            console.log(error)
        }
    }

    useEffect(()=>{
      handleShop()
    },[shopId])

  return (
    <div className='min-h-screen'>
      <button className='back-button' onClick={()=>navigate("/")}>
        <FaArrowLeft />
        <span>Back</span>
      </button>
      {shop && <div className='shop-hero'>
          <img src={shop.image} alt="" />
          <div className='shop-overlay'>
            <FaStore className='text-white text-4xl mb-3 drop-shadow-md'/>
            <h1 className='text-3xl md:text-5xl font-extrabold text-white drop-shadow-lg'>{shop.name}</h1>
            <div className='flex items-center gap-[10px] mt-3'>
              <FaLocationDot size={22} color='#d4a853'/>
              <p className='text-lg font-medium text-gray-200'>{shop.address}</p>
            </div>
          </div>
        </div>}

      <div className='app-page !pt-10'>
        <div className='page-shell section-stack'>
          <div className='section-heading'>
            <div>
              <p className='eyebrow'>Signature dishes</p>
              <h2 className='flex items-center gap-3 !text-3xl'><FaUtensils color='#bf8122'/> Our Menu</h2>
            </div>
          </div>

          {items.length>0?(
            <div className='food-grid'>
                {items.map((item)=>(
                    <FoodCard data={item} key={item.id}/>
                ))}
            </div>
          ):<div className='surface-card center-empty'><p className='muted-copy text-lg mb-0'>No items available.</p></div>}
        </div>
      </div>
    </div>
  )
}

export default Shop
