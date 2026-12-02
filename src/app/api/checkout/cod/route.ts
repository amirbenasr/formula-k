import { type AppliedPromo, PromoError, redeemPromo, resolvePromo } from '@/lib/promo/server'
import { awardPoints, processReferralReward } from '@/utilities/rewards'
import config from '@payload-config'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'

export async function POST(request: NextRequest) {
  try {
    const payload = await getPayload({ config })
    const body = await request.json()

    const { cartId, customerEmail, billingAddress, shippingAddress, userId, promoCode } = body

    if (!cartId) {
      return NextResponse.json({ error: 'Cart ID is required' }, { status: 400 })
    }

    if (!billingAddress) {
      return NextResponse.json({ error: 'Billing address is required' }, { status: 400 })
    }

    // Get the cart
    const cart = await payload.findByID({
      collection: 'carts',
      id: cartId,
      depth: 2,
    })

    if (!cart || !cart.items || cart.items.length === 0) {
      return NextResponse.json({ error: 'Cart is empty or not found' }, { status: 400 })
    }

    // Check inventory for all items
    for (const item of cart.items) {
      const product = typeof item.product === 'object' ? item.product : null
      const variant = typeof item.variant === 'object' ? item.variant : null

      if (variant) {
        if (variant.inventory != null && variant.inventory < item.quantity) {
          return NextResponse.json(
            { error: `Not enough stock for ${product?.title || 'item'}` },
            { status: 400 },
          )
        }
      } else if (product) {
        if (product.inventory != null && product.inventory < item.quantity) {
          return NextResponse.json(
            { error: `Not enough stock for ${product.title}` },
            { status: 400 },
          )
        }
      }
    }

    // Calculate total
    let total = 0
    const orderItems = cart.items.map((item) => {
      const product = typeof item.product === 'object' ? item.product : null
      const variant = typeof item.variant === 'object' ? item.variant : null

      const price = variant?.priceInUSD ?? product?.priceInUSD ?? 0
      total += price * item.quantity

      return {
        product: typeof item.product === 'object' ? item.product?.id : item.product,
        variant: typeof item.variant === 'object' ? item.variant?.id : item.variant,
        quantity: item.quantity,
      }
    })

    // A promo code is re-checked here against the phone on the order: the
    // checkout preview is only a convenience and is never trusted.
    let promo: AppliedPromo | undefined
    if (typeof promoCode === 'string' && promoCode.trim()) {
      try {
        promo = await resolvePromo(payload, {
          code: promoCode,
          phone: (shippingAddress || billingAddress)?.phone,
          subtotal: total,
        })
      } catch (error) {
        if (error instanceof PromoError) {
          return NextResponse.json({ error: error.message }, { status: error.status })
        }
        throw error
      }
    }
    const discount = promo?.discount ?? 0
    const amount = Math.round((total - discount) * 1000) / 1000

    // Create the order
    //
    // Stock is moved by the `orders` collection itself, not here: the
    // `afterChange` hook in `src/collections/Orders` reserves one unit per ordered
    // quantity and gives it back when the order is later cancelled or refunded.
    // Keeping the deduction out of this route is what makes the two directions
    // symmetric — every order that reserves stock through the hook is also one
    // that can release it, however it was created.
    const order = await payload.create({
      collection: 'orders',
      data: {
        items: orderItems,
        shippingAddress: shippingAddress || billingAddress,
        customer: userId || null,
        customerEmail: customerEmail || null,
        status: 'processing',
        amount,
        ...(promo
          ? { promoCode: promo.code, promoDiscount: discount, promoReward: promo.shortLabel }
          : {}),
        currency: 'USD',
      },
    })

    if (promo) await redeemPromo(payload, promo, order.id)

    // Mark cart as purchased
    await payload.update({
      collection: 'carts',
      id: cartId,
      data: {
        status: 'purchased',
        purchasedAt: new Date().toISOString(),
      },
    })

    // Award rewards points if user is a member
    let pointsEarned = 0
    if (userId) {
      const user = await payload.findByID({
        collection: 'users',
        id: userId,
      })

      if (user?.rewardsEnabled) {
        // Award points based on order total (1 point per TND, with tier multiplier)
        const result = await awardPoints(payload, userId, 'purchase', {
          points: Math.floor(amount),
          description: `Order #${order.id} - Earned ${Math.floor(amount)} base points`,
          orderId: order.id,
        })
        pointsEarned = result.pointsAwarded

        // Check if this is first order from a referred user
        if (user.referredBy) {
          const referrerId =
            typeof user.referredBy === 'object' ? user.referredBy.id : user.referredBy

          // Check if referrer already got reward for this user
          const existingReferralReward = await payload.find({
            collection: 'reward-transactions',
            where: {
              and: [
                { user: { equals: referrerId } },
                { action: { equals: 'referral' } },
                { 'metadata.referredUser': { equals: userId } },
              ],
            },
            limit: 1,
          })

          if (existingReferralReward.docs.length === 0) {
            await processReferralReward(payload, referrerId, userId)
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      orderId: order.id,
      total: amount,
      discount,
      productIds: orderItems.map((item) => String(item.product)),
      itemCount: orderItems.reduce((sum, item) => sum + item.quantity, 0),
      message: 'Order placed successfully. Pay on delivery.',
      pointsEarned,
    })
  } catch (error) {
    console.error('COD checkout error:', error)
    return NextResponse.json(
      { error: 'An error occurred while processing your order' },
      { status: 500 },
    )
  }
}
