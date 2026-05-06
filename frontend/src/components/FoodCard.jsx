import React, { useState } from 'react'
import { FaLeaf, FaMinus, FaPlus, FaShoppingCart, FaStar } from "react-icons/fa";
import { FaDrumstickBite } from "react-icons/fa6";
import { FaRegStar } from "react-icons/fa6";
import { useDispatch, useSelector } from 'react-redux';
import { addToCart } from '../redux/userSlice';

function FoodCard({data}) {
const [quantity,setQuantity]=useState(0)
const dispatch=useDispatch()
const {cartItems}=useSelector(state=>state.user)
    const renderStars=(rating)=>{
        const stars=[];
        for (let i = 1; i <= 5; i++) {
           stars.push(
            (i<=rating)?(
                <FaStar key={i} className='text-yellow-500 text-lg'/>
            ):(
                <FaRegStar key={i} className='text-yellow-500 text-lg'/>
            )
           )
        }
        return stars
    }

const handleIncrease=()=>{
    const newQty=quantity+1
    setQuantity(newQty)
}
const handleDecrease=()=>{
    if(quantity>0){
      const newQty=quantity-1
      setQuantity(newQty)
    }
}

  return (
    <div className='food-card flex flex-col transition-transform duration-300 hover:-translate-y-1'>
      <div className='food-card-image'>
        <div className='food-card-type'>{data.foodType=="veg"?<FaLeaf className='text-green-600 text-lg'/>:<FaDrumstickBite className='text-red-600 text-lg'/>}</div>
        <img src={data.image} alt="" className='transition-transform duration-300 hover:scale-105'/>
      </div>

      <div className="food-card-body flex-1">
        <h1 className='font-semibold text-[var(--color-primary-strong)] text-base truncate'>{data.name}</h1>
        <div className='rating-row'>
          {renderStars(data.rating?.average || 0)}
          <span className='text-xs text-[var(--color-copy-muted)] ml-1'>{data.rating?.count || 0}</span>
        </div>
      </div>

      <div className='food-card-footer px-4 pb-4 mt-auto'>
        <span className='price-tag'>Rs. {data.price}</span>
        <div className='quantity-pill'>
          <button className='icon-button !h-[2.1rem] !w-[2.1rem] !min-w-[2.1rem]' onClick={handleDecrease}>
            <FaMinus size={12}/>
          </button>
          <span>{quantity}</span>
          <button className='icon-button !h-[2.1rem] !w-[2.1rem] !min-w-[2.1rem]' onClick={handleIncrease}>
            <FaPlus size={12}/>
          </button>
          <button className={`${cartItems.some(i=>i.id==data.id)?"secondary-button":"primary-button"} !h-[2.6rem] !min-h-[2.6rem] !px-3`}  onClick={()=>{
              quantity>0?dispatch(addToCart({
                    id:data.id,
                    name:data.name,
                    price:data.price,
                    image:data.image,
                    shop:data.shopId || data.shop?.id || data.shop,
                    quantity,
                    foodType:data.foodType
              })):null}}>
            <FaShoppingCart size={16}/>
          </button>
        </div>
      </div>
    </div>
  )
}

export default FoodCard
