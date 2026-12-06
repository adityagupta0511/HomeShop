import PDFDocument from 'pdfkit'
const money=value=>Number.isFinite(value)?'INR '+value.toFixed(2):'Unavailable'

export function invoice(response,order) {
  const pdf=new PDFDocument({margin:50,info:{Title:'HomeShop order invoice '+order.id}})
  pdf.pipe(response)
  pdf.fontSize(26).fillColor('#14543d').text('HomeShop')
  pdf.fontSize(17).fillColor('#16372b').text('Order invoice').moveDown()
  const placed=new Date(order.createdAt)
  pdf.fontSize(11).text('Order ID: '+order.id)
    .text('Placed: '+(Number.isFinite(placed.getTime())?placed.toISOString():'Unavailable'))
    .text('Payment: '+({cod:'Cash on delivery',online:'Razorpay',upi:'UPI'}[order.method]||'Unavailable')+' / '+(order.refundStatus||order.paymentStatus)).moveDown()
  const {name,line,city,state,pin,phone,email}=order.address||{}
  pdf.font('Helvetica-Bold').text('Delivery address').font('Helvetica')
  for(const value of [name,line,[city,state,pin].filter(Boolean).join(', '),phone,email])if(value)pdf.text(value)
  pdf.moveDown().font('Helvetica-Bold').text('Purchased items').font('Helvetica')
  for(const item of order.items){
    if(pdf.y+pdf.heightOfString(item.name)+40>pdf.page.height-50)pdf.addPage()
    pdf.text(item.name).text(item.quantity+' x '+money(item.price)+' = '+money(item.quantity*item.price)).moveDown(.4)
  }
  if(pdf.y+140>pdf.page.height-50)pdf.addPage()
  pdf.moveDown().text('Subtotal: '+money(order.subtotal)).text('Discount: '+money(order.discount))
    .text('Delivery: '+money(order.delivery)).text('Tax: '+(Number.isFinite(order.tax)?money(order.tax):'No separate tax recorded'))
    .font('Helvetica-Bold').fontSize(14).text('Total: '+money(order.total))
  if(order.refundedAmountPaise>0)pdf.fontSize(11).text('Processed refund: '+money(order.refundedAmountPaise/100))
  pdf.end()
}
