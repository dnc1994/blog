export function ViewTransition({ 
  children 
}: { 
  children: React.ReactNode 
}) {
  return (
    <div className='flex-1' style={{ viewTransitionName: 'crossfade' }}>
      {children}
    </div>
  )
}

