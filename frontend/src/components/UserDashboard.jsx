import React, { useEffect, useRef, useState } from 'react'
import Nav from './NaV.JSX'
import { categories } from '../category'
import CategoryCard from './CategoryCard'
import { FaCircleChevronLeft, FaCircleChevronRight } from "react-icons/fa6";
import { useSelector } from 'react-redux';
import FoodCard from './FoodCard';
import { useNavigate } from 'react-router-dom';

function UserDashboard() {
  const {currentCity,shopInMyCity,itemsInMyCity,searchItems}=useSelector(state=>state.user)
  const cateScrollRef=useRef()
  const shopScrollRef=useRef()
  const navigate=useNavigate()
  const [showLeftCateButton,setShowLeftCateButton]=useState(false)
  const [showRightCateButton,setShowRightCateButton]=useState(false)
  const [showLeftShopButton,setShowLeftShopButton]=useState(false)
  const [showRightShopButton,setShowRightShopButton]=useState(false)
  const [updatedItemsList,setUpdatedItemsList]=useState([])

  const handleFilterByCategory=(category)=>{
    if(category=="All"){
      setUpdatedItemsList(itemsInMyCity)
    }else{
      const filteredList=itemsInMyCity?.filter(i=>i.category===category)
      setUpdatedItemsList(filteredList)
    }
  }

  useEffect(()=>{
    setUpdatedItemsList(itemsInMyCity)
  },[itemsInMyCity])

  const updateButton=(ref,setLeftButton,setRightButton)=>{
    const element=ref.current
    if(element){
      setLeftButton(element.scrollLeft>0)
      setRightButton(element.scrollLeft+element.clientWidth<element.scrollWidth)
    }
  }

  const scrollHandler=(ref,direction)=>{
    if(ref.current){
      ref.current.scrollBy({
        left:direction=="left"?-200:200,
        behavior:"smooth"
      })
    }
  }

  useEffect(()=>{
    if(cateScrollRef.current){
      updateButton(cateScrollRef,setShowLeftCateButton,setShowRightCateButton)
      updateButton(shopScrollRef,setShowLeftShopButton,setShowRightShopButton)
      cateScrollRef.current.addEventListener('scroll',()=>{
        updateButton(cateScrollRef,setShowLeftCateButton,setShowRightCateButton)
      })
      shopScrollRef.current.addEventListener('scroll',()=>{
         updateButton(shopScrollRef,setShowLeftShopButton,setShowRightShopButton)
      })
    }

    return ()=>{
      cateScrollRef?.current?.removeEventListener("scroll",()=>{
        updateButton(cateScrollRef,setShowLeftCateButton,setShowRightCateButton)
      })
      shopScrollRef?.current?.removeEventListener("scroll",()=>{
        updateButton(shopScrollRef,setShowLeftShopButton,setShowRightShopButton)
      })
    }
  },[categories])

  return (
    <div className='app-page'>
      <Nav />
      <div className='page-shell section-stack'>
        {searchItems && searchItems.length>0 && (
          <div className='surface-card p-5'>
            <div className='section-heading border-b border-[rgba(26,71,42,0.1)] pb-3'>
              <div>
                <p className='eyebrow'>Filtered picks</p>
                <h2 className='!text-2xl !mb-0'>Search Results</h2>
              </div>
            </div>
            <div className='food-grid mt-5'>
              {searchItems.map((item)=>(
                <FoodCard data={item} key={item.id}/>
              ))}
            </div>
          </div>
        )}

        <section className='hero-panel'>
          <div className='hero-grid'>
            <div>
              <p className='eyebrow !text-[rgba(243,223,176,0.95)]'>Curated for {currentCity}</p>
              <h1 className='text-4xl md:text-6xl font-bold'>Discover your next favorite meal.</h1>
              <p className='max-w-2xl text-[rgba(247,242,231,0.88)] mt-4'>
                Fresh dishes, trusted local kitchens, and a calmer premium visual style drawn from the reference design.
              </p>
            </div>
            <div className='hero-spotlight'>
              <p className='eyebrow !text-[rgba(243,223,176,0.95)]'>Today&apos;s highlights</p>
              <div className='stats-grid'>
                <div className='stat-card'><span className='muted-copy'>Nearby shops</span><strong>{shopInMyCity?.length || 0}</strong></div>
                <div className='stat-card'><span className='muted-copy'>Menu picks</span><strong>{itemsInMyCity?.length || 0}</strong></div>
              </div>
            </div>
          </div>
        </section>

        <section className='surface-card p-5'>
          <div className='section-heading'>
            <div>
              <p className='eyebrow'>Explore</p>
              <h2 className='!text-2xl'>Inspiration for your first order</h2>
            </div>
          </div>
          <div className='arrow-strip'>
            {showLeftCateButton &&  <button className='primary-button strip-arrow left !min-h-[2.7rem] !px-3' onClick={()=>scrollHandler(cateScrollRef,"left")}><FaCircleChevronLeft /></button>}
            <div className='horizontal-strip' ref={cateScrollRef}>
              {categories.map((cate, index) => (
                <CategoryCard name={cate.category} image={cate.image} key={index} onClick={()=>handleFilterByCategory(cate.category)}/>
              ))}
            </div>
            {showRightCateButton &&  <button className='primary-button strip-arrow right !min-h-[2.7rem] !px-3' onClick={()=>scrollHandler(cateScrollRef,"right")}><FaCircleChevronRight /></button>}
          </div>
        </section>

        <section className='surface-card p-5'>
          <div className='section-heading'>
            <div>
              <p className='eyebrow'>Local kitchens</p>
              <h2 className='!text-2xl'>Best shops in {currentCity}</h2>
            </div>
          </div>
          <div className='arrow-strip'>
            {showLeftShopButton &&  <button className='primary-button strip-arrow left !min-h-[2.7rem] !px-3' onClick={()=>scrollHandler(shopScrollRef,"left")}><FaCircleChevronLeft /></button>}
            <div className='horizontal-strip' ref={shopScrollRef}>
              {shopInMyCity?.map((shop, index) => (
                <CategoryCard name={shop.name} image={shop.image} key={index} onClick={()=>navigate(`/shop/${shop.id}`)}/>
              ))}
            </div>
            {showRightShopButton &&  <button className='primary-button strip-arrow right !min-h-[2.7rem] !px-3' onClick={()=>scrollHandler(shopScrollRef,"right")}><FaCircleChevronRight /></button>}
          </div>
        </section>

        <section className='surface-card p-5'>
          <div className='section-heading'>
            <div>
              <p className='eyebrow'>Recommended</p>
              <h2 className='!text-2xl'>Suggested Food Items</h2>
            </div>
          </div>
          <div className='food-grid'>
            {updatedItemsList?.map((item,index)=>(
              <FoodCard key={index} data={item}/>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

export default UserDashboard
