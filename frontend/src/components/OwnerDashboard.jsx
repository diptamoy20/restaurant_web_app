import React from 'react'
import Nav from './NaV.JSX'
import { useSelector } from 'react-redux'
import { FaUtensils, FaPen } from "react-icons/fa";
import { useNavigate } from 'react-router-dom';
import OwnerItemCard from './ownerItemCard';

function OwnerDashboard() {
  const { myShopData } = useSelector(state => state.owner)
  const navigate = useNavigate()

  return (
    <div className='app-page'>
      <Nav />
      <div className='page-shell section-stack'>
        {!myShopData &&
          <div className='flex justify-center items-center'>
            <div className='dashboard-card w-full max-w-md hover:shadow-xl transition-shadow duration-300'>
              <div className='flex flex-col items-center text-center'>
                <FaUtensils className='text-[var(--color-accent-strong)] w-16 h-16 sm:w-20 sm:h-20 mb-4' />
                <h2 className='text-xl sm:text-2xl font-bold text-[var(--color-primary-strong)] mb-2'>Add Your Restaurant</h2>
                <p className='muted-copy mb-4 text-sm sm:text-base'>Join our food delivery platform and reach hungry customers every day.</p>
                <button className='primary-button' onClick={() => navigate("/create-edit-shop")}>Get Started</button>
              </div>
            </div>
          </div>
        }

        {myShopData &&
          <div className='w-full flex flex-col items-center gap-6'>
            <section className='hero-panel w-full'>
              <div className='hero-grid'>
                <div>
                  <p className='eyebrow !text-[rgba(243,223,176,0.95)]'>Owner dashboard</p>
                  <h1 className='text-4xl md:text-5xl flex items-center gap-3'><FaUtensils className='text-[var(--color-accent)] w-10 h-10' />Welcome to {myShopData.name}</h1>
                  <p className='mt-3 text-[rgba(247,242,231,0.88)]'>{myShopData.city}, {myShopData.state}</p>
                  <p className='text-[rgba(247,242,231,0.88)]'>{myShopData.address}</p>
                </div>
                <div className='hero-spotlight'>
                  <p className='eyebrow !text-[rgba(243,223,176,0.95)]'>At a glance</p>
                  <div className='stats-grid'>
                    <div className='stat-card'><span className='muted-copy'>Menu items</span><strong>{myShopData.items.length}</strong></div>
                    <div className='stat-card'><span className='muted-copy'>Profile status</span><strong>Live</strong></div>
                  </div>
                </div>
              </div>
            </section>

            <div className='dashboard-card overflow-hidden hover:shadow-2xl transition-all duration-300 w-full max-w-3xl relative'>
              <button className='primary-button absolute top-4 right-4 !min-h-[2.6rem] !px-3' onClick={()=>navigate("/create-edit-shop")}>
                <FaPen size={20}/>
              </button>
              <img src={myShopData.image} alt={myShopData.name} className='w-full h-48 sm:h-64 object-cover'/>
              <div className='p-4 sm:p-6'>
                <h1 className='text-xl sm:text-2xl font-bold text-[var(--color-primary-strong)] mb-2'>{myShopData.name}</h1>
                <p className='muted-copy'>{myShopData.city},{myShopData.state}</p>
                <p className='muted-copy mb-4'>{myShopData.address}</p>
              </div>
            </div>

            {myShopData.items.length==0 &&
              <div className='flex justify-center items-center'>
                <div className='dashboard-card w-full max-w-md hover:shadow-xl transition-shadow duration-300'>
                  <div className='flex flex-col items-center text-center'>
                    <FaUtensils className='text-[var(--color-accent-strong)] w-16 h-16 sm:w-20 sm:h-20 mb-4' />
                    <h2 className='text-xl sm:text-2xl font-bold text-[var(--color-primary-strong)] mb-2'>Add Your Food Item</h2>
                    <p className='muted-copy mb-4 text-sm sm:text-base'>Share your creations with customers by adding them to the menu.</p>
                    <button className='primary-button' onClick={() => navigate("/add-item")}>Add Food</button>
                  </div>
                </div>
              </div>
            }

            {myShopData.items.length>0 && <div className='flex flex-col items-center gap-4 w-full max-w-3xl'>
              {myShopData.items.map((item,index)=>(
                <OwnerItemCard data={item} key={index}/>
              ))}
            </div>}
          </div>}
      </div>
    </div>
  )
}

export default OwnerDashboard
