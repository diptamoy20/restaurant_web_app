import React from 'react'
import { IoIosArrowRoundBack } from "react-icons/io";
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import CartItemCard from '../components/CartItemCard';

function CartPage() {
    const navigate = useNavigate()
    const { cartItems, totalAmount } = useSelector(state => state.user)
    return (
        <div className='app-page'>
            <div className='page-shell'>
                <div className='section-heading'>
                    <div className='flex items-center gap-3'>
                        <button className='icon-button' onClick={() => navigate("/")}><IoIosArrowRoundBack size={24} /></button>
                        <div>
                            <p className='eyebrow'>Order summary</p>
                            <h1 className='!text-3xl !mb-0'>Your Cart</h1>
                        </div>
                    </div>
                </div>
                {cartItems?.length == 0 ? (
                    <div className='surface-card center-empty'>
                        <p className='muted-copy text-lg mb-0'>Your cart is empty.</p>
                    </div>
                ) : (
                    <div className='cart-layout'>
                        <div className='stack-list'>
                            {cartItems?.map((item, index) => (
                                <CartItemCard data={item} key={index} />
                            ))}
                        </div>
                        <div className='summary-card'>
                            <div className='summary-rows'>
                                <div className='summary-row'>
                                    <h2 className='!text-xl !mb-0'>Items</h2>
                                    <span>{cartItems.length}</span>
                                </div>
                                <div className='summary-row total'>
                                    <span>Total Amount</span>
                                    <strong>Rs. {totalAmount}</strong>
                                </div>
                            </div>
                            <button className='primary-button w-full mt-4' onClick={()=>navigate("/checkout")}>Proceed to Checkout</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export default CartPage
