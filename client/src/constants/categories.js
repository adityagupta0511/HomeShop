export const categories = [
  {name:'Vegetables',art:'/editorial/vegetables.webp',description:'Greens, roots & more',color:'#e7f0df'},
  {name:'Fruit',art:'/editorial/fruit.webp',description:'Seasonal fruit & favorites',color:'#fae7e6'},
  {name:'Dairy & Eggs',art:'/editorial/dairy.webp',description:'Milk, cheese & eggs',color:'#f5eddc'},
  {name:'Pantry',art:'/editorial/pantry.webp',description:'Grains, oils & spices',color:'#f4e8d8'},
  {name:'Snacks',art:'/editorial/snacks.webp',description:'Sweet & savory bites',color:'#f1e6f0'},
  {name:'Drinks',art:'/editorial/drinks.webp',description:'Juices, sodas & more',color:'#fdebd3'},
  {name:'Meat & Seafood',art:'/editorial/seafood.webp',description:'Chicken, fish & seafood',color:'#f9e7e1'},
]

export const categoryLink = name => '/products?category='+encodeURIComponent(name)
