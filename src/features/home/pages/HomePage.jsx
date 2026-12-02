import { useState } from 'react'
import CourseSection from '../components/CourseSection'
import HomeDecorations from '../components/HomeDecorations'
import HomeFooter from '../components/HomeFooter'
import HomeHeader from '../components/HomeHeader'
import HomeHero from '../components/HomeHero'
import LearningSteps from '../components/LearningSteps'
import VisioSection from '../components/VisioSection'
import usePublishedCourseTeachers from '../../courses/usePublishedCourseTeachers'
import usePublishedCourses from '../../courses/usePublishedCourses'
import './HomePage.css'

export default function HomePage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [teacherId, setTeacherId] = useState('')
  const {
    courses,
    pagination,
    isLoading,
    error,
    retry: retryCourses,
  } = usePublishedCourses({ page, search, teacherId })
  const {
    teachers,
    isLoading: teachersLoading,
    error: teachersError,
    retry: retryTeachers,
  } = usePublishedCourseTeachers()

  function retry() {
    retryCourses()
    retryTeachers()
  }

  function applyCourseFilters(criteria) {
    setPage(1)
    setSearch(criteria.search)
    setTeacherId(criteria.filters.teacherId ?? '')
  }

  return (
    <div className="home-page">
      <a className="home-page__skip-link" href="#main-content">
        Aller au contenu
      </a>
      <HomeDecorations />
      <HomeHeader />

      <main className="home-page__main" id="main-content">
        <HomeHero />
        <CourseSection
          courses={courses}
          error={error}
          hasActiveFilters={Boolean(search || teacherId)}
          isLoading={isLoading}
          onFilterChange={applyCourseFilters}
          onPageChange={setPage}
          onRetry={retry}
          pagination={pagination}
          teachers={teachers}
          teachersError={teachersError}
          teachersLoading={teachersLoading}
        />
        <LearningSteps />
        <VisioSection />
      </main>

      <HomeFooter />
    </div>
  )
}
