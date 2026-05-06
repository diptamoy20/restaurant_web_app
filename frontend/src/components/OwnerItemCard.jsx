import axios from 'axios';
import React from 'react'
import { FaPen, FaTrashAlt } from "react-icons/fa";
import { useNavigate } from 'react-router-dom';
import { serverUrl } from '../App';
import { useDispatch } from 'react-redux';
import { setMyShopData } from '../redux/ownerSlice';

function OwnerItemCard({data}) {
    const navigate=useNavigate()
    const dispatch=useDispatch()
    const handleDelete=async () => {
      try {
        const result=await axios.delete(`${serverUrl}/api/item/${data.id}`,{withCredentials:true})
        dispatch(setMyShopData(result.data))
      } catch (error) {
        console.log(error)
      }
    }
  return (
    <div className='mini-card flex overflow-hidden w-full max-w-2xl'>
      <div className='w-36 flex-shrink-0 bg-gray-50'>
        <img src={data.image} alt="" className='w-full h-full object-cover'/>
      </div>
      <div className='flex flex-col justify-between p-3 flex-1'>
          <div>
            <h2 className='text-base font-semibold text-[var(--color-primary-strong)]'>{data.name}</h2>
            <p className='muted-copy'><span className='font-medium text-[var(--color-copy)]'>Category:</span> {data.category}</p>
            <p className='muted-copy'><span className='font-medium text-[var(--color-copy)]'>Food Type:</span> {data.foodType}</p>
          </div>
          <div className='flex items-center justify-between'>
            <div className='text-[var(--color-accent-strong)] font-bold'>Rs. {data.price}</div>
            <div className='flex items-center gap-2'>
              <div className='icon-button' onClick={()=>navigate(`/edit-item/${data.id}`)}>
                <FaPen size={16}/>
              </div>
              <div className='danger-button !h-[2.8rem] !w-[2.8rem] !min-w-[2.8rem] !p-0' onClick={handleDelete}>
                <FaTrashAlt size={16}/>
              </div>
            </div>
          </div>
      </div>
    </div>
  )
}

export default OwnerItemCard
