import React from 'react'

function CategoryCard({name,image,onClick}) {
  return (
    <div className='showcase-card shrink-0 cursor-pointer transition-transform hover:-translate-y-1' onClick={onClick}>
      <div className='showcase-media'>
        <img src={image} alt="" className='w-full h-full object-cover transition-transform duration-300 hover:scale-110'/>
        <div className='showcase-label'>{name}</div>
      </div>
    </div>
  )
}

export default CategoryCard
