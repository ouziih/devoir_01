import { useParams } from 'react-router-dom'
import { labs } from '../labs/Catalogue'
import { Catalogue } from '../App';

export default function Serve() {
  const { slug } = useParams()

  const lesson = labs.find(
    (lesson) => lesson.Slug === slug
  )

  if (!lesson) {
    return <Catalogue/>
  }

  const Demo = lesson.Demo

  return <Demo contenu={lesson.Name}/>
}