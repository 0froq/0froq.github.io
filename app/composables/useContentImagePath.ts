import type { InjectionKey, MaybeRefOrGetter } from 'vue'
import { inject, provide, toValue } from 'vue'

const contentImagePathKey: InjectionKey<() => string> = Symbol('content-image-path')

export function provideContentImagePath(path: MaybeRefOrGetter<string>) {
  provide(contentImagePathKey, () => toValue(path))
}

export function useContentImagePath() {
  return inject(contentImagePathKey, null)
}
