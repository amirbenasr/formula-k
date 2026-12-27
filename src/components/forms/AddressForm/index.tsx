'use client'

import { normalizeTunisianPhone } from '@/lib/promo/tagAndGlow'
import React, { useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAddresses } from '@payloadcms/plugin-ecommerce/client/react'
import { GOVERNORATES, TUNISIA } from '@/lib/tunisia'
import { Address, Config } from '@/payload-types'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { Button } from '@/components/ui/button'
import { deepMergeSimple } from 'payload/shared'
import { FormError } from '@/components/forms/FormError'
import { FormItem } from '@/components/forms/FormItem'

type AddressFormValues = {
  title?: string | null
  firstName?: string | null
  lastName?: string | null
  company?: string | null
  addressLine1?: string | null
  addressLine2?: string | null
  city?: string | null
  state?: string | null
  postalCode?: string | null
  country?: string | null
  phone?: string | null
}

type Props = {
  addressID?: Config['db']['defaultIDType']
  initialData?: Omit<Address, 'country' | 'id' | 'updatedAt' | 'createdAt'> & { country?: string }
  callback?: (data: Partial<Address>) => void
  /**
   * If true, the form will not submit to the API.
   */
  skipSubmission?: boolean
}

export const AddressForm: React.FC<Props> = ({
  addressID,
  initialData,
  callback,
  skipSubmission,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<AddressFormValues>({
    // The shop only delivers in Tunisia; older saved addresses get corrected on save.
    defaultValues: { ...initialData, country: TUNISIA.value },
  })

  // Keep a governorate typed by hand in an older address selectable.
  const governorateOptions: string[] =
    initialData?.state && !(GOVERNORATES as readonly string[]).includes(initialData.state)
      ? [initialData.state, ...GOVERNORATES]
      : [...GOVERNORATES]

  const { createAddress, updateAddress } = useAddresses()

  const onSubmit = useCallback(
    async (data: AddressFormValues) => {
      const newData = deepMergeSimple(initialData || {}, data)

      if (!skipSubmission) {
        if (addressID) {
          await updateAddress(addressID, newData)
        } else {
          await createAddress(newData)
        }
      }

      if (callback) {
        callback(newData)
      }
    },
    [initialData, skipSubmission, callback, addressID, updateAddress, createAddress],
  )

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {/* Cash on delivery in Tunisia only: the courier needs a name, a phone, a
          governorate, a city and a street. Everything else is optional or fixed. */}
      <input type="hidden" {...register('country')} />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-6">
        <FormItem className="sm:col-span-3">
          <Label htmlFor="firstName">Prénom*</Label>
          <Input
            autoComplete="given-name"
            id="firstName"
            {...register('firstName', { required: 'Le prénom est obligatoire.' })}
          />
          {errors.firstName ? <FormError message={errors.firstName.message} /> : null}
        </FormItem>

        <FormItem className="sm:col-span-3">
          <Label htmlFor="lastName">Nom*</Label>
          <Input
            autoComplete="family-name"
            id="lastName"
            {...register('lastName', { required: 'Le nom est obligatoire.' })}
          />
          {errors.lastName ? <FormError message={errors.lastName.message} /> : null}
        </FormItem>

        <FormItem className="sm:col-span-6">
          <Label htmlFor="phone">Téléphone*</Label>
          <Input
            autoComplete="tel"
            id="phone"
            inputMode="tel"
            placeholder="22 123 456"
            type="tel"
            {...register('phone', {
              required: 'Le téléphone est obligatoire pour la livraison.',
              validate: (value) =>
                normalizeTunisianPhone(value) !== null ||
                'Numéro tunisien à 8 chiffres, ex. 22 123 456.',
            })}
          />
          <p className="text-xs text-muted">Le livreur vous appelle avant de passer.</p>
          {errors.phone ? <FormError message={errors.phone.message} /> : null}
        </FormItem>

        <FormItem className="sm:col-span-3">
          <Label htmlFor="state">Gouvernorat*</Label>
          <Select
            {...register('state', { required: 'Le gouvernorat est obligatoire.' })}
            defaultValue={initialData?.state || ''}
            onValueChange={(value) => {
              setValue('state', value, { shouldValidate: true })
            }}
          >
            <SelectTrigger className="w-full" id="state">
              <SelectValue placeholder="Choisir" />
            </SelectTrigger>
            <SelectContent>
              {governorateOptions.map((governorate) => (
                <SelectItem key={governorate} value={governorate}>
                  {governorate}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.state ? <FormError message={errors.state.message} /> : null}
        </FormItem>

        <FormItem className="sm:col-span-3">
          <Label htmlFor="city">Ville*</Label>
          <Input
            autoComplete="address-level2"
            id="city"
            placeholder="ex. La Marsa"
            {...register('city', { required: 'La ville est obligatoire.' })}
          />
          {errors.city ? <FormError message={errors.city.message} /> : null}
        </FormItem>

        <FormItem className="sm:col-span-6">
          <Label htmlFor="addressLine1">Adresse*</Label>
          <Input
            autoComplete="address-line1"
            id="addressLine1"
            placeholder="Rue, numéro, immeuble…"
            {...register('addressLine1', { required: "L'adresse est obligatoire." })}
          />
          {errors.addressLine1 ? <FormError message={errors.addressLine1.message} /> : null}
        </FormItem>

        <FormItem className="sm:col-span-4">
          <Label htmlFor="addressLine2">Complément (optionnel)</Label>
          <Input
            autoComplete="address-line2"
            id="addressLine2"
            placeholder="Appartement, étage, repère…"
            {...register('addressLine2')}
          />
          {errors.addressLine2 ? <FormError message={errors.addressLine2.message} /> : null}
        </FormItem>

        <FormItem className="sm:col-span-2">
          <Label htmlFor="postalCode">Code postal (optionnel)</Label>
          <Input
            autoComplete="postal-code"
            id="postalCode"
            inputMode="numeric"
            {...register('postalCode')}
          />
          {errors.postalCode ? <FormError message={errors.postalCode.message} /> : null}
        </FormItem>
      </div>

      <Button className="w-full sm:w-auto" size="lg" type="submit">
        Enregistrer l’adresse
      </Button>
    </form>
  )
}
