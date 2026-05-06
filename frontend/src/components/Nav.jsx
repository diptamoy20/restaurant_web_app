import React, { useEffect, useState } from 'react'
import { FaLocationDot, FaPlus } from "react-icons/fa6";
import { IoIosSearch } from "react-icons/io";
import { FiShoppingCart } from "react-icons/fi";
import { useDispatch, useSelector } from 'react-redux';
import { RxCross2 } from "react-icons/rx";
import { serverUrl } from '../App';
import { setSearchItems, setUserData } from '../redux/userSlice';
import { TbReceipt2 } from "react-icons/tb";
import { useNavigate } from 'react-router-dom';
import projectLogo from "../assets/project-logo.svg"

function Nav() {
    const { userData, currentCity ,cartItems, itemsInMyCity } = useSelector(state => state.user)
    const { myShopData} = useSelector(state => state.owner)
    const [showInfo, setShowInfo] = useState(false)
    const [showSearch, setShowSearch] = useState(false)
    const [query,setQuery]=useState("")
    const dispatch = useDispatch()
    const navigate=useNavigate()

    const handleLogOut = async () => {
        try {
            await fetch(`${serverUrl}/api/auth/signout`, {
              method: "POST",
              credentials: "include"
            })
            dispatch(setUserData(null))
        } catch (error) {
            console.log(error)
        }
    }

    useEffect(()=>{
        if(query){
          const normalized = query.trim().toLowerCase()
          const filtered = (itemsInMyCity || []).filter((item)=>
            item.name?.toLowerCase().includes(normalized) ||
            item.category?.toLowerCase().replaceAll("_"," ").includes(normalized) ||
            item.shop?.name?.toLowerCase().includes(normalized)
          )
          dispatch(setSearchItems(filtered))
        }else{
          dispatch(setSearchItems(null))
        }
    },[query, itemsInMyCity, dispatch])

    return (
        <>
            <header className='app-nav overflow-visible'>
                <div className='app-nav-inner'>
                    <div className='brand-link cursor-pointer' onClick={() => navigate("/")}>
                        <span className='brand-mark'>
                            <img src={projectLogo} alt="Vingo logo" />
                        </span>
                        <div className='brand-copy'>
                            <span>Curated delivery</span>
                            <strong>Foodyply</strong>
                        </div>
                    </div>

                    {userData.role == "user" && (
                        <div className='nav-center'>
                            <div className='nav-search-panel'>
                                <div className='nav-search-location'>
                                    <FaLocationDot size={20} />
                                    <div className='truncate'>{currentCity}</div>
                                </div>
                                <div className='nav-search-field'>
                                    <IoIosSearch size={22} className='text-[var(--color-accent-strong)]' />
                                    <input
                                        type="text"
                                        placeholder='Search delicious food...'
                                        onChange={(e)=>setQuery(e.target.value)}
                                        value={query}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    <div className='nav-actions'>
                        {userData.role == "user" && (
                            showSearch
                                ? <button className='icon-button md:hidden' onClick={() => setShowSearch(false)}><RxCross2 size={20} /></button>
                                : <button className='icon-button md:hidden' onClick={() => setShowSearch(true)}><IoIosSearch size={20} /></button>
                        )}

                        {userData.role == "owner" ? (
                            <>
                                {myShopData && (
                                    <button className='nav-pill' onClick={()=>navigate("/add-item")}>
                                        <FaPlus size={18} />
                                        <span className='hidden md:inline'>Add Food Item</span>
                                    </button>
                                )}
                                <button className='nav-pill' onClick={()=>navigate("/my-orders")}>
                                    <TbReceipt2 size={18}/>
                                    <span className='hidden md:inline'>My Orders</span>
                                </button>
                            </>
                        ) : (
                            <>
                                {userData.role=="user" && (
                                    <button className='nav-cart' onClick={()=>navigate("/cart")}>
                                        <FiShoppingCart size={22} />
                                        <span className='nav-cart-badge'>{cartItems.length}</span>
                                    </button>
                                )}
                                <button className='nav-pill hidden md:inline-flex' onClick={()=>navigate("/my-orders")}>
                                    <TbReceipt2 size={18}/>
                                    <span>My Orders</span>
                                </button>
                            </>
                        )}

                        <button className='avatar-button' onClick={() => setShowInfo(prev => !prev)}>
                            {userData?.fullName.slice(0, 1)}
                        </button>
                    </div>
                </div>

                {showSearch && userData.role == "user" && (
                    <div className='mobile-search md:hidden'>
                        <div className='nav-search-panel'>
                            <div className='nav-search-location'>
                                <FaLocationDot size={20} />
                                <div className='truncate'>{currentCity}</div>
                            </div>
                            <div className='nav-search-field'>
                                <IoIosSearch size={22} className='text-[var(--color-accent-strong)]' />
                                <input
                                    type="text"
                                    placeholder='Search delicious food...'
                                    onChange={(e)=>setQuery(e.target.value)}
                                    value={query}
                                />
                            </div>
                        </div>
                    </div>
                )}
            </header>

            {showInfo && <div className='profile-popover flex flex-col gap-[10px]'>
                <div className='text-[17px] font-semibold text-[var(--color-primary-strong)]'>{userData.fullName}</div>
                {userData.role=="user" && <button className='ghost-button md:hidden' onClick={()=>navigate("/my-orders")}>My Orders</button>}
                <button className='ghost-button' onClick={handleLogOut}>Log Out</button>
            </div>}
        </>
    )
}

export default Nav
