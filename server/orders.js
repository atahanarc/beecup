import {rewardCost,awardDelivery,movement} from './stars.js';
// Private server module. Inject an Admin Firestore client. Never dispatch raw client
// events to these functions. Provider signatures and machine identity are checked
// by the respective adapters before invoking these transaction boundaries.
function check(ok, code) {
  if (!ok) throw new Error(code);
}
function key(value) {
  check(typeof value==='string' && /^[A-Za-z0-9_-]{1,128}$/.test(value)
    && !/^__.*__$/.test(value),'invalid_id');
  return value;
}
function priceOf(value) {
  const str=String(value ?? '').trim();
  check(/^\d+(?:[.,]\d{1,2})?$/.test(str),'invalid_price');
  const cents=Math.round(Number(str.replace(',','.'))*100);
  check(Number.isSafeInteger(cents) && cents>0,'invalid_price');
  return cents;
}
function quantity(value) {
  check((typeof value==='number' || typeof value==='string' && /^\d+$/.test(value))
    && Number.isSafeInteger(Number(value)) && Number(value)>=0,'invalid_stock');
  return Number(value);
}
function normalize(input) {
  const machineId=key(input.machineId);
  check(input.currency==='TRY' && Array.isArray(input.items) &&
    input.items.length>0 && input.items.length<=50,'invalid_cart');
  const items=input.items.map(({id,quantity,unitCents})=>{
    check(Number.isSafeInteger(quantity) && quantity>0 && Number.isSafeInteger(unitCents) && unitCents>0,'invalid_item');
    return {id:key(id),quantity,unitCents};
  }).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  check(new Set(items.map(i=>i.id)).size===items.length,'duplicate_item');
  const amountCents=items.reduce((n,i)=>n+i.quantity*i.unitCents,0);
  check(Number.isSafeInteger(amountCents) && amountCents===input.amountCents,'invalid_amount');
  if(input.reward===true) {
    check(items.length===1 && items[0].quantity===1,'one_reward_item');
    return {machineId,items,amountCents:0,currency:'TRY',starCost:rewardCost};
  }
  return {machineId,items,amountCents,currency:'TRY'};
}
function held(holds,id) {
  return holds.reduce((total,h)=>total+(h.items.find(i=>i.id===id)?.quantity ?? 0),0);
}
function active(ledger,now) {
  return (ledger?.holds ?? []).filter(h=>h.paid || h.expiresAt>now);
}
export function orderService(db,{now=Date.now,ttlMs=300000}={}) {
  check(Number.isSafeInteger(ttlMs) && ttlMs>0,'invalid_ttl');
  const ref=(name,id)=>db.doc(name+'/'+key(id));
  const read=async(tx,name,id)=>(await tx.get(ref(name,id))).data();

  function saveHolds(tx,machineId,machine,holds) {
    tx.set(ref('machineHolds',machineId),{holds});
    if(!machine) return;
    // The public location only needs counts grouped by product and release time.
    const groups=new Map();
    for(const hold of holds) {
      const until=hold.paid ? 0 : hold.expiresAt;
      for(const {id,quantity} of hold.items) {
        const key=JSON.stringify([id,until]);
        const count=groups.get(key)?.quantity ?? 0;
        groups.set(key,{id,until,quantity:count+quantity});
      }
    }
    tx.update(ref('locations',machineId),{reservedStock:[...groups.values()]});
  }

  // Publish only customer-visible fields in the same transaction.
  function publish(tx,order) {
    const {owner,orderId,machineName,items,amountCents,createdAt,expiresAt,state}=order;
    tx.set(db.doc('users/'+key(owner)+'/orderHistory/'+key(orderId)),{
      machineName,items,amountCents,createdAt,expiresAt,state,
      ...(order.starCost ? {starCost:order.starCost} : {}),
      updatedAt:order.updatedAt ?? createdAt
    });
  }

  // orderId is a stable server-issued attempt ID, owner is from a verified session.
  async function reserve(orderId,owner,input) {
    check(typeof owner==='string' && owner.length>0,'missing_owner');
    const quote=normalize(input);
    const {machineId,items}=quote;
    const fingerprint=JSON.stringify(quote);
    return db.runTransaction(async tx=>{
      check(!await read(tx,'accountClosures',owner),'account_closing');
      const prior=await read(tx,'orders',orderId);
      if(prior) {
        check(prior.owner===owner && prior.fingerprint===fingerprint,'attempt_conflict');
        if(prior.state==='reserved' && prior.expiresAt<=now()) {
          const update={state:'expired',updatedAt:now()};
          tx.update(ref('orders',orderId),update);
          publish(tx,{...prior,...update});
          return {...prior,...update};
        }
        return prior;
      }
      const machine=await read(tx,'locations',machineId);
      check(machine?.status==='active','machine_closed');
      const ledger=await read(tx,'machineHolds',machineId);
      const products=await Promise.all(items.map(i=>read(tx,'products',i.id)));
      if(quote.starCost) {
        const points=(await read(tx,'users',owner))?.points;
        check(Number.isSafeInteger(points) && points>=quote.starCost,'insufficient_stars');
      }
      const createdAt=now();
      const holds=active(ledger,createdAt);
      items.forEach((item,index)=>{
        const product=products[index];
        check(product && product.active!==false && product.name?.trim(),'product_missing');
        check(priceOf(product.price)===item.unitCents,'price_changed');
        check(quantity(machine.inventory?.[item.id] ?? 0)-held(holds,item.id)>=item.quantity,'insufficient_stock');
      });
      const expiresAt=createdAt+ttlMs;
      const order={...quote,machineName:machine.name || machineId,
        items:items.map((item,n)=>({...item,name:products[n].name.trim()})),orderId,owner,fingerprint,createdAt,expiresAt,state:'reserved'};
      saveHolds(tx,machineId,machine,[...holds,{orderId,items,expiresAt}]);
      tx.set(ref('orders',orderId),order);
      publish(tx,order);
      return order;
    });
  }

  async function transition(orderId,event) {
    return db.runTransaction(async tx=>{
      const order=await read(tx,'orders',orderId);
      check(order,'unknown_order');
      const {machineId,state,items}=order;
      const ledger=await read(tx,'machineHolds',machineId);
      const machine=await read(tx,'locations',machineId);
      if(order.starCost) check(!['captured','refunded'].includes(event.type),'reward_no_payment');
      const payment=event.type==='captured' ? await read(tx,'paymentRefs',event.paymentId) : null;
      const at=now();
      const holds=active(ledger,at);
      const others=holds.filter(h=>h.orderId!==orderId);
      const hasHold=others.length<holds.length;
      let next, keep=false, extra={};
      switch(event.type) {
        case 'expire':
          if(state!=='reserved' || at<order.expiresAt) return order;
          next='expired';
          break;
        case 'cancel':
          check(event.owner===order.owner,'wrong_owner');
          if(state==='cancelled') return order;
          check(state==='reserved','not_reserved');
          next='cancelled';
          break;
        case 'redeem': {
          check(order.starCost && event.owner===order.owner && event.machineId===machineId,'invalid_reward');
          if(order.redeemedAt!==undefined) return order;
          check(state==='reserved' && hasHold,'not_reserved');
          check(machine?.status==='active' && items.every(i=>quantity(machine.inventory?.[i.id] ?? 0)>=held(holds,i.id)),'unavailable');
          const points=(await read(tx,'users',order.owner))?.points;
          check(Number.isSafeInteger(points) && points>=order.starCost,'insufficient_stars');
          tx.update(ref('users',order.owner),{points:points-order.starCost});
          movement(tx,ref('users',order.owner),'redeem_'+orderId,'redeem',-order.starCost,at);
          extra.redeemedAt=at;
          keep=true;
          next='redeemed';
          break;
        }
        case 'captured': {
          check(event.currency===order.currency && event.amountCents===order.amountCents,'payment_mismatch');
          if(payment) {
            check(payment.orderId===orderId && order.paymentId===event.paymentId,'payment_reused');
            return order;
          }
          check(!order.paymentId && ['reserved','expired','cancelled'].includes(state),'unexpected_capture');
          tx.set(ref('paymentRefs',event.paymentId),{orderId});
          extra.paymentId=event.paymentId;
          keep=state==='reserved' && hasHold && machine?.status==='active' &&
            items.every(i=>quantity(machine.inventory?.[i.id] ?? 0)>=held(holds,i.id));
          next=keep?'paid':'refund_pending';
          break;
        }
        case 'delivered':
        case 'none_dispensed':
        case 'uncertain': {
          check(event.machineId===machineId && (order.starCost ? event.rewardOrderId===orderId :
            event.paymentId===order.paymentId),'machine_mismatch');
          if(order.outcome===event.type) return order;
          check(hasHold && (state===(order.starCost?'redeemed':'paid') || state==='review' && event.reconciled===true),'not_paid');
          extra.outcome=event.type;
          keep=event.type==='uncertain';
          next=keep?'review':event.type==='none_dispensed'?'refund_pending':'delivered';
          if(order.starCost && next==='refund_pending') {
            const points=(await read(tx,'users',order.owner))?.points;
            check(Number.isSafeInteger(points) && points>=0 && Number.isSafeInteger(points+order.starCost),'invalid_profile');
            tx.update(ref('users',order.owner),{points:points+order.starCost});
            movement(tx,ref('users',order.owner),'return_'+orderId,'return',order.starCost,at);
            next='stars_returned';
          }
          if(next==='delivered') {
            if (!order.starCost && order.amountCents>0) {
              const result=await awardDelivery(tx,ref('users',order.owner),orderId,at);
              // Never block confirmed physical delivery for a missing loyalty profile.
              if(result===null) extra.starAwardPending=true;
            }
            const inventory={...machine?.inventory};
            for(const item of items) {
              const before=quantity(inventory[item.id] ?? 0);
              check(before>=item.quantity,'reconcile_inventory');
              inventory[item.id]=before-item.quantity;
            }
            tx.update(ref('locations',machineId),{inventory,lastStockUpdate:new Date(at).toISOString()});
          }
          break;
        }
        case 'refunded':
          check(event.paymentId===order.paymentId && event.currency==='TRY' &&
            event.amountCents===order.amountCents,'refund_mismatch');
          if(state==='refunded') return order;
          check(state==='refund_pending','unexpected_refund');
          next='refunded';
          break;
        default: throw Error('unknown_event');
      }
      if(keep) others.push({orderId,items,paid:true,expiresAt:order.expiresAt});
      saveHolds(tx,machineId,machine,others);
      const update={state:next,updatedAt:at,...extra};
      tx.update(ref('orders',orderId),update);
      publish(tx,{...order,...update});
      return {...order,...update};
    });
  }
  return {reserve,transition};
}
