function initNotes() {

    let nextID = 0
    const nextWindowAnchorID = () => nextID++

    const noteTippies = []
    const noteEls = []
    const choiceTippies = []
    const choiceEls = []
    const appTippies = []
    const appEls = []

    // add loadInfoWindow callbacks
    const teiRefEls = document.getElementsByTagName('tei-ref')
    for (const teiRefEl of teiRefEls) {
        const type = teiRefEl.getAttribute('type')
        if (type === 'reference') {
            const target = teiRefEl.getAttribute('target')
            const anchorID = nextWindowAnchorID()
            teiRefEl.setAttribute("data-window-anchor", anchorID)
            teiRefEl.setAttribute("onclick", `window.open("${target}", "_blank")`)
        } else if (type === 'external-link') {
            const target = teiRefEl.getAttribute('target')
            teiRefEl.setAttribute("onclick", `window.open("${target}", "_blank")`)
        }
    }

    // create callbacks for tei-name
    const teiNameEls = document.getElementsByTagName('tei-name')
    for (const teiNameEl of teiNameEls) {
        const target = teiNameEl.getAttribute('ref')
        const anchorID = nextWindowAnchorID()
        teiNameEl.setAttribute("data-window-anchor", anchorID)
        teiNameEl.setAttribute("onclick", `loadInfoWindow("${target}",${anchorID})`)
    }

    // for tei-ref that are not references or external links, create a popup tooltip
    // that displays the associated tei-note
    for (const teiRefEl of teiRefEls) {
        const type = teiRefEl.getAttribute('type')
        if (type !== 'reference' && type !== 'external-link') {
            const instance = tippy(teiRefEl, {
                content: (reference) => {
                    const target = reference.getAttribute('target')
                    if (!target || !target.startsWith('#')) return ''
                    const note = document.getElementById(target.slice(1))
                    return note ? note.innerHTML : ''
                },
                allowHTML: true,
                maxWidth: 500,
                interactive: true,
                theme: 'light-border'
            })
            noteTippies.push(instance)
            noteEls.push(teiRefEl)
        }
    }

    // create popup tooltips for choice elements
    const teiChoiceEls = document.getElementsByTagName('tei-choice')
    for (const teiChoiceEl of teiChoiceEls) {
        const teiOrigEl = teiChoiceEl.getElementsByTagName('tei-orig')[0]
        const teiRegEl = teiChoiceEl.getElementsByTagName('tei-reg')[0]
        if (!teiOrigEl || !teiRegEl) continue

        // display reg inline and hide orig
        teiOrigEl.style.display = 'none'

        const resp = (teiOrigEl.getAttribute('resp') || teiOrigEl.getAttribute('data-tei-resp') || '')
            .replace(/^#/, '')
            .toUpperCase()
        const label = resp === 'LW' ? 'LW' : resp === 'NN' ? 'NN' : 'MS'

        const instance = tippy(teiChoiceEl, {
            content: () => {
                // content of tooltip is the orig
                return `<i>${label}:</i> ${teiOrigEl.innerHTML}`
            },
            allowHTML: true,
            interactive: true,
            theme: 'light-border'
        })
        choiceTippies.push(instance)
        choiceEls.push(teiRegEl)
    }

    // create popup tooltips for app elements
    const teiAppEls = document.getElementsByTagName('tei-app')
    for (const teiAppEl of teiAppEls) {
        const mainEl =
            teiAppEl.querySelector(':scope > tei-lem') ||
            teiAppEl.querySelector(':scope > tei-rdg[wit~="#mel"], :scope > tei-rdg[data-tei-wit~="#mel"]')
        const altRdgs = Array.from(teiAppEl.querySelectorAll(':scope > tei-rdg'))
            .filter(el => el !== mainEl)
        if (!mainEl || altRdgs.length === 0) continue

        // display main reading inline and hide alternate readings
        altRdgs.forEach(rdg => { rdg.style.display = 'none' })

        const instance = tippy(teiAppEl, {
            content: () => altRdgs.map(rdg => {
                const rawWit = rdg.getAttribute('wit') || rdg.getAttribute('data-tei-wit') || ''
                const label = rawWit
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean)
                    .map(w => w.replace(/^#/, '').toUpperCase())
                    .join(', ') || 'MS'
                return `<i>${label}:</i> ${rdg.innerHTML}`
            }).join('<br>'),
            allowHTML: true,
            interactive: true,
            theme: 'light-border'
        })
        appTippies.push(instance)
        appEls.push(mainEl)
    }

    // wire up checkboxes to toggle tooltips and inline styling together
    const bindToggle = (checkboxId, bodyClass, instances, styledEls, activeStyle) => {
        const checkbox = document.getElementById(checkboxId)
        if (!checkbox) return

        const applyState = () => {
            const show = checkbox.checked
            document.body.classList.toggle(bodyClass, !show)
            for (const inst of instances) {
                if (show) {
                    inst.enable()
                } else {
                    inst.hide()
                    inst.disable()
                }
            }
            for (const el of styledEls) {
                if (show) {
                    if (activeStyle) {
                        el.style.setProperty('text-decoration', activeStyle.textDecoration)
                        el.style.setProperty('color', activeStyle.color)
                        el.style.setProperty('cursor', 'pointer')
                    } else {
                        el.style.removeProperty('text-decoration')
                        el.style.removeProperty('border-bottom')
                        el.style.removeProperty('color')
                        el.style.removeProperty('cursor')
                    }
                } else {
                    el.style.setProperty('text-decoration', 'none', 'important')
                    el.style.setProperty('border-bottom', 'none', 'important')
                    el.style.setProperty('color', 'inherit', 'important')
                    el.style.setProperty('cursor', 'auto', 'important')
                }
            }
        }

        checkbox.addEventListener('change', applyState)
        applyState()
    }

    const variantStyle = { textDecoration: 'underline', color: '#5f0000' }
    bindToggle('toggle-app', 'hide-app', appTippies, appEls, variantStyle)
    bindToggle('toggle-choice', 'hide-choice', choiceTippies, choiceEls, variantStyle)
    bindToggle('toggle-note', 'hide-note', noteTippies, noteEls, null)
}

function createImageWindow(anchorID, url) {
    const imageWindowContent = `
        <img src="${url}"/>
    `
    floatingWindow(`image-window-${anchorID}`,imageWindowContent)
}

function highlightImage( on, id ) {
    if( on ) {
        document.getElementById(id).classList.add("highlight-image")
    } else {
        document.getElementById(id).classList.remove("highlight-image")
    }
}

//helper function
const delay = (ms) => {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function initThumbs(tlLeaf,iiif,MSPath) {
    // go through all the facs attributes and render them to the sidebar
    const thumbnailMarginEl = document.getElementById('thumbnail-margin')
    const facsEls = document.querySelectorAll('tei-pb')
    let i = 0
    let minOffset = 0
    for( const facsEl of facsEls ) {
        if (!facsEl.getAttribute('facs')) {
            continue;
        }
        const url = iiif ? `${ facsEl.getAttribute('facs')}/full/120,/0/default.jpg` : facsEl.getAttribute('facs')
        const topOffset = Math.max(facsEl.offsetTop, minOffset)
        const imageEl = document.createElement('img')
        imageEl.id = `thumb-${i++}`
        facsEl.id = `inline-${imageEl.id}`
        imageEl.classList.add('thumbnail')
        imageEl.style.top = `${topOffset}px`
        imageEl.setAttribute('src',url)
        const surfaceID = facsEl.getAttribute('corresp') || facsEl.getAttribute('sameAs')
        const ecURL = `${window.location.origin}/${MSPath}#/ec/${surfaceID}/f/${surfaceID}/transcription`
        const onClickFn = tlLeaf ? `window.open("${ecURL}")` : `createImageWindow("${imageEl.id}","${url}")`
        imageEl.setAttribute('onclick',onClickFn)
        imageEl.setAttribute('onmouseenter',`highlightImage( true, "${facsEl.id}"); highlightImage( true, "${imageEl.id}")`)
        imageEl.setAttribute('onmouseleave',`highlightImage( false, "${facsEl.id}"); highlightImage( false, "${imageEl.id}")`)
        thumbnailMarginEl.appendChild(imageEl)
        
        // create an icon which is linked to the image
        facsEl.innerHTML=`<img onclick='${onClickFn}' style="padding-top: 2px" height="15" width="12" src="/images/pb.png"/>`
        facsEl.setAttribute('onmouseenter',`highlightImage( true, "${imageEl.id}"); highlightImage( true, "${facsEl.id}")`)
        facsEl.setAttribute('onmouseleave',`highlightImage( false, "${imageEl.id}"); highlightImage( false, "${facsEl.id}")`)

        await delay(10)
        minOffset = topOffset + imageEl.offsetHeight + 8
    }
}

function adjustThumbs(num) {
    const thumbnails = document.querySelectorAll('.thumbnail')
    let minOffset = 0;
    for (const el of thumbnails) {
        if (el.offsetHeight === 0 && num < 100) {
            setTimeout(() => {
                adjustThumbs(num + 1)
            }, 50)
            break;
        } else {
            if (el.offsetTop >= minOffset) {
                minOffset = el.offsetTop + el.offsetHeight + 8
                continue;
            } else {
                el.style.top = `${minOffset}px`
                minOffset = minOffset + el.offsetHeight + 8
            }
        }
    }
}

function init(tl_leaf,iiif,MSPath) {
    initNotes()
    initThumbs(tl_leaf,iiif,MSPath)
    setTimeout(() => {
        adjustThumbs(0)
    }, 50)
}