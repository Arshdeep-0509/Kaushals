'use client';

import * as React from 'react';
import { Heart } from 'lucide-react';
import { useForm } from 'react-hook-form';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { notify } from '@/components/ui/notify';
import { validateEmail } from '@/lib/validation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatINR } from '@/lib/utils';

function Block({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <h3 className="mb-5 text-eyebrow">{title}</h3>
      {children}
    </div>
  );
}

const variants = ['default', 'outline', 'ghost', 'link'] as const;
const sizes = ['sm', 'default', 'lg'] as const;

// Client forms validate with lib/validation (zod stays on the server: lib/schemas.ts).
function NewsletterForm() {
  const form = useForm<{ email: string }>({ defaultValues: { email: '' } });

  return (
    <Form {...form}>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={form.handleSubmit((values) => notify(`Subscribed ${values.email}`))}
      >
        <FormField
          control={form.control}
          name="email"
          rules={{ validate: (value) => validateEmail(value) ?? true }}
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-label">
                Newsletter (react-hook-form + lib/validation)
              </FormLabel>
              <FormControl>
                <Input type="email" autoComplete="email" placeholder="you@example.com" {...field} />
              </FormControl>
              <FormDescription>Submit empty to see validation.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" variant="outline" className="justify-self-start">
          Subscribe
        </Button>
      </form>
    </Form>
  );
}

export function Primitives() {
  const [price, setPrice] = React.useState<number[]>([2000, 15000]);

  return (
    <div className="grid grid-cols-1 gap-14 md:gap-16">
      <Block title="Buttons · variants">
        <div className="flex flex-wrap items-center gap-4">
          {variants.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant === 'default' ? 'Primary' : variant}
            </Button>
          ))}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="icon" aria-label="Add to wishlist">
                <Heart strokeWidth={1.4} aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Add to wishlist</TooltipContent>
          </Tooltip>
          <Button disabled>Disabled</Button>
          <Button asChild variant="outline">
            <a href="#primitives">As link (asChild)</a>
          </Button>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-4 bg-espresso p-6">
          <Button variant="ivory">Ivory on dark</Button>
          <span className="text-small text-ivory">For hero imagery</span>
        </div>
      </Block>

      <Block title="Buttons · sizes">
        <div className="flex flex-wrap items-end gap-4">
          {sizes.map((size) => (
            <Button key={size} size={size}>
              Size {size}
            </Button>
          ))}
        </div>
        <Button size="full" className="mt-4 md:max-w-sm">
          Add to bag · full
        </Button>
      </Block>

      <Separator />

      <div className="grid gap-10 md:grid-cols-2 md:gap-12">
        <Block title="Text inputs">
          <div className="grid gap-6">
            <div className="grid gap-2">
              <Label htmlFor="sg-name" className="text-label">
                Full name
              </Label>
              <Input id="sg-name" placeholder="Ananya Sharma" autoComplete="name" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="sg-pin" className="text-label text-sale">
                PIN code
              </Label>
              <Input
                id="sg-pin"
                inputMode="numeric"
                defaultValue="1100"
                aria-invalid
                aria-describedby="sg-pin-error"
              />
              <p id="sg-pin-error" className="text-small text-sale">
                Enter a 6-digit PIN code.
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="sg-note" className="text-label">
                Gift note
              </Label>
              <Textarea id="sg-note" placeholder="Write a short message" />
            </div>
          </div>
        </Block>

        <Block title="Form">
          <div className="grid gap-8">
            <NewsletterForm />
            <div className="grid gap-2">
              <Label htmlFor="sg-size" className="text-label">
                Size
              </Label>
              <Select>
                <SelectTrigger id="sg-size">
                  <SelectValue placeholder="Select a size" />
                </SelectTrigger>
                <SelectContent>
                  {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Block>
      </div>

      <div className="grid gap-10 md:grid-cols-3 md:gap-12">
        <Block title="Checkbox">
          <div className="grid gap-5">
            <div className="flex items-center gap-3">
              <Checkbox id="sg-gift" defaultChecked />
              <Label htmlFor="sg-gift">Gift wrap this order</Label>
            </div>
            <div className="flex items-center gap-3">
              <Checkbox id="sg-news" />
              <Label htmlFor="sg-news">Email me new arrivals</Label>
            </div>
          </div>
        </Block>

        <Block title="Radio group">
          <RadioGroup defaultValue="standard" aria-label="Delivery">
            <div className="flex items-center gap-3">
              <RadioGroupItem value="standard" id="sg-standard" />
              <Label htmlFor="sg-standard">Standard · free</Label>
            </div>
            <div className="flex items-center gap-3">
              <RadioGroupItem value="express" id="sg-express" />
              <Label htmlFor="sg-express">Express · {formatINR(250)}</Label>
            </div>
          </RadioGroup>
        </Block>

        <Block title="Switch">
          <div className="flex items-center gap-3">
            <Switch id="sg-switch" defaultChecked />
            <Label htmlFor="sg-switch">Show sale items only</Label>
          </div>
        </Block>
      </div>

      <Block title="Slider" className="md:max-w-md">
        <Slider
          min={0}
          max={50000}
          step={500}
          value={price}
          onValueChange={setPrice}
          thumbLabels={['Minimum price', 'Maximum price']}
        />
        <p className="mt-3 flex justify-between text-small text-brown-soft">
          <span>{formatINR(price[0] ?? 0)}</span>
          <span>{formatINR(price[1] ?? 0)}</span>
        </p>
      </Block>

      <Separator />

      <div className="grid gap-10 md:grid-cols-2 md:gap-12">
        <Block title="Accordion">
          <Accordion type="single" collapsible defaultValue="details">
            <AccordionItem value="details">
              <AccordionTrigger>Product details</AccordionTrigger>
              <AccordionContent>
                Pure chanderi silk kurti with hand-embroidered zari yoke. Straight fit, side slits,
                three-quarter sleeves.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="care">
              <AccordionTrigger>Fabric and care</AccordionTrigger>
              <AccordionContent>Dry clean only. Store folded in a muslin cloth.</AccordionContent>
            </AccordionItem>
            <AccordionItem value="shipping">
              <AccordionTrigger>Shipping and returns</AccordionTrigger>
              <AccordionContent>
                Ships in 3–5 days across India. Easy returns within 7 days of delivery.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </Block>

        <Block title="Tabs">
          <Tabs defaultValue="description">
            <TabsList>
              <TabsTrigger value="description">Description</TabsTrigger>
              <TabsTrigger value="fit">Size and fit</TabsTrigger>
              <TabsTrigger value="reviews">Reviews</TabsTrigger>
            </TabsList>
            <TabsContent value="description">
              A lehenga in ivory raw silk, finished with gold gota work.
            </TabsContent>
            <TabsContent value="fit">Model is 5&apos;7&quot; and wears size S.</TabsContent>
            <TabsContent value="reviews">No reviews yet.</TabsContent>
          </Tabs>
        </Block>
      </div>

      <div className="grid gap-10 md:grid-cols-2 md:gap-12">
        <Block title="Badges">
          <div className="flex flex-wrap gap-3 bg-gold-soft p-6">
            <Badge variant="new">New</Badge>
            <Badge variant="sale">Sale</Badge>
            <Badge variant="soldout">Sold out</Badge>
            <Badge variant="outline">Outline</Badge>
          </div>
        </Block>

        <Block title="Skeleton card">
          <div className="w-48" role="status" aria-label="Loading product">
            <Skeleton className="aspect-[3/4] w-full" />
            <Skeleton className="mt-4 h-4 w-3/4" />
            <Skeleton className="mt-2 h-4 w-1/3" />
          </div>
        </Block>
      </div>

      <Separator />

      <Block title="Overlays and feedback">
        <div className="flex flex-wrap gap-4">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline">Open right sheet</Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>Your bag</SheetTitle>
                <SheetDescription>2 items · {formatINR(18998)}</SheetDescription>
              </SheetHeader>
              <div className="flex-1 px-6 text-body">Bag contents go here.</div>
              <SheetFooter>
                <Button size="full">Checkout</Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline">Open bottom sheet</Button>
            </SheetTrigger>
            <SheetContent side="bottom">
              <SheetHeader>
                <SheetTitle>Select size</SheetTitle>
                <SheetDescription>Press Esc or tap outside to close.</SheetDescription>
              </SheetHeader>
              <div className="grid grid-cols-3 gap-3 px-6 pb-6">
                {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                  <Button key={s} variant="outline" size="sm">
                    {s}
                  </Button>
                ))}
              </div>
            </SheetContent>
          </Sheet>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Open dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Size guide</DialogTitle>
                <DialogDescription>
                  Measurements are in inches. If you are between sizes, choose the larger one.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter showCloseButton>
                <Button>Got it</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button
            onClick={() =>
              notify('Added to bag', {
                description: 'Chanderi silk kurti · Size M',
                action: { label: 'View bag', onClick: () => undefined },
              })
            }
          >
            Fire toast
          </Button>
        </div>
      </Block>
    </div>
  );
}
