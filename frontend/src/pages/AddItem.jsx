import React, { useState } from 'react'
import { IoIosArrowRoundBack } from "react-icons/io";
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { FaUtensils } from "react-icons/fa";
import axios from 'axios';
import { serverUrl } from '../App';
import { setMyShopData } from '../redux/ownerSlice';
import { ClipLoader } from 'react-spinners';

function AddItem() {
    const navigate = useNavigate()
    const [loading,setLoading]=useState(false)
    const [name, setName] = useState("")
    const [price, setPrice] = useState(0)
    const [frontendImage, setFrontendImage] = useState(null)
    const [backendImage, setBackendImage] = useState(null)
    const [category, setCategory] = useState("")
    const [foodType, setFoodType] = useState("veg")
    const categories = ["Snacks","Main Course","Desserts","Pizza","Burgers","Sandwiches","South Indian","North Indian","Chinese","Fast Food","Others"]
    const dispatch = useDispatch()

    const handleImage = (e) => {
        const file = e.target.files[0]
        setBackendImage(file)
        setFrontendImage(URL.createObjectURL(file))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        try {
            const formData = new FormData()
            formData.append("name",name)
            formData.append("category",category)
            formData.append("foodType", foodType)
            formData.append("price", price)
            if (backendImage) {
                formData.append("image", backendImage)
            }
            const result = await axios.post(`${serverUrl}/api/item`, formData, { withCredentials: true })
            dispatch(setMyShopData(result.data))
            setLoading(false)
            navigate("/")
        } catch (error) {
            console.log(error)
            setLoading(false)
        }
    }

    return (
        <div className='form-shell'>
            <div className='form-card'>
                <div className='form-header'>
                    <div className='flex items-center gap-3 mb-4'>
                        <button className='icon-button' onClick={() => navigate("/")}><IoIosArrowRoundBack size={24} /></button>
                        <div>
                            <p className='eyebrow'>Menu management</p>
                            <h1 className='!mb-0 !text-3xl'>Add Food</h1>
                        </div>
                    </div>
                    <div className='flex items-center gap-3 text-[var(--color-primary)]'><FaUtensils className='w-8 h-8' /><p className='muted-copy mb-0'>Keep the item workflow the same while aligning the page to the new design direction.</p></div>
                </div>
                <form className='form-grid' onSubmit={handleSubmit}>
                    <div className='form-field'>
                        <label>Name</label>
                        <input type="text" placeholder='Enter food name' onChange={(e) => setName(e.target.value)} value={name} />
                    </div>
                    <div className='form-field'>
                        <label>Food Image</label>
                        <input type="file" accept='image/*' onChange={handleImage} />
                        {frontendImage && <div className='mt-4'><img src={frontendImage} alt="" className='w-full h-48 object-cover rounded-[18px] border border-[var(--color-border)]' /></div>}
                    </div>
                    <div className='form-field'>
                        <label>Price</label>
                        <input type="number" placeholder='0' onChange={(e) => setPrice(e.target.value)} value={price} />
                    </div>
                    <div className='form-field'>
                        <label>Select Category</label>
                        <select onChange={(e) => setCategory(e.target.value)} value={category}>
                            <option value="">select Category</option>
                            {categories.map((cate, index) => (
                                <option value={cate} key={index}>{cate}</option>
                            ))}
                        </select>
                    </div>
                    <div className='form-field'>
                        <label>Select Food Type</label>
                        <select onChange={(e) => setFoodType(e.target.value)} value={foodType}>
                            <option value="veg" >veg</option>
                            <option value="non veg" >non veg</option>
                        </select>
                    </div>
                    <button className='primary-button w-full' disabled={loading}>{loading?<ClipLoader size={20} color='white' />:"Save"}</button>
                </form>
            </div>
        </div>
    )
}

export default AddItem
