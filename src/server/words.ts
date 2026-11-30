export const rot13 = (value: string): string =>
  value.replace(/[a-z]/gi, (letter) => {
    const base = letter <= 'Z' ? 65 : 97
    return String.fromCharCode(((letter.charCodeAt(0) - base + 13) % 26) + base)
  })

export const encodedWords: readonly string[] = [
  'shpx*', 'fuvg*', 'ohyyfuvg*', 'ovgpu*', 'phag*', 'nffubyr*', 'nefrubyr*', 'onfgneq*', 'qvpxurnq*', 'jnax*',
  'gjng*', 'juber*', 'fyhg*', 'chffl', 'pbpxfhpxre*', 'zbgureshpx*', 'wnpxnff*', 'qbhpuront*', 'qhzonff*',
  'ergneq*', 'avttre*', 'avttn*', 'snttbg*', 'snt', 'sntf', 'xvxr*', 'fcvp', 'fcvpf', 'puvax*', 'genaal',
  'genaavrf', 'furznyr*', 'qlxr', 'qlxrf', 'pbba', 'pbbaf', 'cnxv', 'enturnq*', 'tbbx*', 'jrgonpx*', 'ornare*',
  'gbjryurnq*', 'cbea*', 'oybjwbo*', 'unaqwbo*', 'zreqr*', 'chgnva*', 'chgr', 'chgrf', 'fnybcr', 'fnybcrf',
  'fnybcneq*', 'pbaaneq*', 'pbaanffr*', 'raphyr*', 'ongneq*', 'obeqry', 'avdhr', 'avdhrf', 'avdhre*',
  'avdhrm*', 'avdhnvg*', 'agz', 'sqc', 'crqr', 'crqrf', 'gncrggr*', 'arter*', 'obhtabhyr*', 'lbhcva*',
  'tbhvar*', 'fhprhe*', 'fhprhfr*'
]

export const allowedWords: ReadonlySet<string> = new Set(['shitake', 'shiitake', 'wankel', 'negresco'])