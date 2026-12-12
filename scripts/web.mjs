import {at} from './cases.mjs'
import {documentPage} from './render.mjs'
import {write} from './runtime.mjs'
write(at('review.html'),documentPage())
