package exam

import "github.com/google/uuid"

type ExamDTO struct {
	ID          uuid.UUID `json:"id"`
	Name        string    `json:"name"`
	Category    string    `json:"category"`
	Description string    `json:"description"`
	Status      string    `json:"status"`
}

type CategoryGroupDTO struct {
	Category string    `json:"category"`
	Exams    []ExamDTO `json:"exams"`
}

type TopicDTO struct {
	ID   uuid.UUID `json:"id"`
	Name string    `json:"name"`
}

type SubjectDTO struct {
	Topics      []TopicDTO `json:"topics"`
	ID          uuid.UUID  `json:"id"`
	Name        string     `json:"name"`
	Description string     `json:"description"`
}

type SectionDTO struct {
	ID          uuid.UUID `json:"id"`
	ExamID      uuid.UUID `json:"exam_id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	SortOrder   int       `json:"sort_order"`
}
