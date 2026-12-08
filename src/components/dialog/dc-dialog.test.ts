import { fixture, html, expect, oneEvent } from '@open-wc/testing'
import './dc-dialog.js'
import type { DcDialog } from './dc-dialog.js'

describe('dc-dialog', () => {
  it('is closed by default', async () => {
    const el = await fixture<DcDialog>(html`<dc-dialog>Content</dc-dialog>`)
    expect(el.open).to.be.false
    const inner = el.shadowRoot!.querySelector('dialog')!
    expect(inner.open).to.be.false
  })

  it('opens the internal dialog as a modal when open becomes true', async () => {
    const el = await fixture<DcDialog>(html`<dc-dialog>Content</dc-dialog>`)
    el.open = true
    await el.updateComplete
    const inner = el.shadowRoot!.querySelector('dialog')!
    expect(inner.open).to.be.true
  })

  it('renders slotted content', async () => {
    const el = await fixture<DcDialog>(html`<dc-dialog>Hello</dc-dialog>`)
    el.open = true
    await el.updateComplete
    expect(el.textContent?.trim()).to.equal('Hello')
  })

  it('closes and fires a close event when the backdrop is clicked', async () => {
    const el = await fixture<DcDialog>(html`<dc-dialog>Content</dc-dialog>`)
    el.open = true
    await el.updateComplete
    const inner = el.shadowRoot!.querySelector('dialog')!
    const listener = oneEvent(el, 'close')
    inner.dispatchEvent(new MouseEvent('click'))
    await listener
    expect(el.open).to.be.false
  })

  it('sets open to false when the native dialog closes for any reason', async () => {
    // Exercises the MutationObserver fallback path directly (see dc-dialog.ts firstUpdated()):
    // calling close() on the internal element the way an external ESC-key close would, bypassing
    // this component's own _handleClick.
    const el = await fixture<DcDialog>(html`<dc-dialog>Content</dc-dialog>`)
    el.open = true
    await el.updateComplete
    const inner = el.shadowRoot!.querySelector('dialog')!
    const listener = oneEvent(el, 'close')
    inner.close()
    await listener
    expect(el.open).to.be.false
  })

  it('stays open on a backdrop click and on Escape with closedby="none", closing only when told', async () => {
    const el = await fixture<DcDialog>(html`<dc-dialog closedby="none">Content</dc-dialog>`)
    el.open = true
    await el.updateComplete
    const inner = el.shadowRoot!.querySelector('dialog')!
    inner.dispatchEvent(new MouseEvent('click'))
    const cancel = new Event('cancel', { cancelable: true })
    inner.dispatchEvent(cancel)
    await el.updateComplete
    expect(cancel.defaultPrevented).to.be.true
    expect(inner.open).to.be.true
    expect(el.open).to.be.true
    el.open = false
    await el.updateComplete
    expect(inner.open).to.be.false
  })

  it('takes Escape but not a backdrop click with closedby="closerequest"', async () => {
    const el = await fixture<DcDialog>(html`<dc-dialog closedby="closerequest">Content</dc-dialog>`)
    el.open = true
    await el.updateComplete
    const inner = el.shadowRoot!.querySelector('dialog')!
    inner.dispatchEvent(new MouseEvent('click'))
    await el.updateComplete
    expect(el.open).to.be.true
    const cancel = new Event('cancel', { cancelable: true })
    inner.dispatchEvent(cancel)
    expect(cancel.defaultPrevented).to.be.false
  })

  it('lets Escape through by default and hands closedby to the internal dialog', async () => {
    const el = await fixture<DcDialog>(html`<dc-dialog>Content</dc-dialog>`)
    el.open = true
    await el.updateComplete
    const inner = el.shadowRoot!.querySelector('dialog')!
    expect(inner.getAttribute('closedby')).to.equal('any')
    const cancel = new Event('cancel', { cancelable: true })
    inner.dispatchEvent(cancel)
    expect(cancel.defaultPrevented).to.be.false
    el.closedby = 'none'
    await el.updateComplete
    expect(inner.getAttribute('closedby')).to.equal('none')
  })

  it('forwards a host aria-label onto the internal dialog', async () => {
    const el = await fixture<DcDialog>(html`<dc-dialog aria-label="Settings">Content</dc-dialog>`)
    const inner = el.shadowRoot!.querySelector('dialog')!
    expect(inner.getAttribute('aria-label')).to.equal('Settings')
  })

  it('honors a consumer-set --dc-dialog-max-width, keeping the default when unset', async () => {
    // Below the 480px default and well under any reasonable test-runner viewport,
    // so this exercises the var() substitution itself rather than the separate
    // `calc(100vw - ...)` viewport clamp the same expression also applies.
    const narrow = await fixture<DcDialog>(
      html`<dc-dialog style="--dc-dialog-max-width: 300px">Content</dc-dialog>`,
    )
    const inner = narrow.shadowRoot!.querySelector('dialog')!
    expect(getComputedStyle(inner).maxWidth).to.equal('300px')

    const plain = await fixture<DcDialog>(html`<dc-dialog>Content</dc-dialog>`)
    const innerPlain = plain.shadowRoot!.querySelector('dialog')!
    expect(getComputedStyle(innerPlain).maxWidth).to.equal('480px')
  })

  it('wraps its text within its width wherever it is placed, even inside a line that does not wrap', async () => {
    const row = document.createElement('div')
    row.style.cssText = 'white-space: nowrap; text-align: end'
    document.body.append(row)
    const el = await fixture<DcDialog>(
      html`<dc-dialog style="--dc-dialog-max-width: 300px"
        >${'A sentence long enough to need more than one line inside the dialog. '.repeat(4)}</dc-dialog
      >`,
      { parentNode: row },
    )
    el.open = true
    await el.updateComplete
    const inner = el.shadowRoot!.querySelector('dialog')!
    expect(getComputedStyle(inner).whiteSpace).to.equal('normal')
    expect(getComputedStyle(inner).textAlign).to.equal('start')
    expect(inner.scrollWidth).to.be.at.most(inner.clientWidth)
  })

  it('opens as a full-height sheet along the end edge with placement="end", and in the middle without it', async () => {
    const sheet = await fixture<DcDialog>(html`<dc-dialog placement="end">Content</dc-dialog>`)
    sheet.open = true
    await sheet.updateComplete
    const box = sheet.shadowRoot!.querySelector('dialog')!.getBoundingClientRect()
    expect(Math.round(box.right)).to.equal(document.documentElement.clientWidth)
    expect(Math.round(box.top)).to.equal(0)
    expect(Math.round(box.height)).to.equal(window.innerHeight)
    expect(Math.round(box.width)).to.equal(Math.min(384, window.innerWidth))

    const centred = await fixture<DcDialog>(html`<dc-dialog>Content</dc-dialog>`)
    centred.open = true
    await centred.updateComplete
    const middle = centred.shadowRoot!.querySelector('dialog')!.getBoundingClientRect()
    const gapStart = middle.left
    const gapEnd = document.documentElement.clientWidth - middle.right
    expect(Math.abs(gapStart - gapEnd)).to.be.below(2)
    sheet.open = false
    centred.open = false
  })

  it('takes a consumer-set --dc-dialog-sheet-width for the sheet', async () => {
    const sheet = await fixture<DcDialog>(html`<dc-dialog placement="end" style="--dc-dialog-sheet-width: 300px">Content</dc-dialog>`)
    sheet.open = true
    await sheet.updateComplete
    expect(Math.round(sheet.shadowRoot!.querySelector('dialog')!.getBoundingClientRect().width)).to.equal(300)
    sheet.open = false
  })
})
