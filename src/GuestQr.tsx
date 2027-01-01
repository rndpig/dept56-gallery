import { useRef } from 'react'
import { Button } from './Button'

/** Opens the code guests scan to reach /tour: the tour, the hunts, the 3D village and voting. */
export function GuestQr() {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <Button className="col-span-2 sm:col-span-1" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        Show guest QR code
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="guest-qr-title"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto max-h-[95dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-3xl border border-gray-200 bg-surface p-0 text-center text-gray-900 backdrop:bg-black/70"
      >
        <div className="space-y-3 p-4">
          <h2 id="guest-qr-title" className="text-xl font-semibold">Scan to explore the village</h2>
          <img src="/tour-qr.svg" alt="QR code for dept56.rndpig.com/tour" className="mx-auto aspect-square w-full max-w-[60dvh] rounded-2xl" />
          <p>dept56.rndpig.com/tour</p>
          <Button className="w-full" onClick={() => dialog.current?.close()}>Done</Button>
        </div>
      </dialog>
    </>
  )
}
