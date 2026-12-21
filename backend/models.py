from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Text
from database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    full_name = Column(String)
    role = Column(String, default="volunteer") # volunteer, coordinator, organizer, admin
    city = Column(String, default="Москва")
    skills = Column(String, default="") # например: "сортировка,водитель"
    safety_clearances = Column(String, default="") # например: "18+,инструктаж"
    experience_years = Column(Integer, default=0)
    rating = Column(Float, default=5.0)

class Project(Base):
    __tablename__ = "projects"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(Text)
    city = Column(String)
    status = Column(String, default="Активен")
    eco_metric_goal = Column(String)
    eco_metric_fact = Column(String, default="0 кг")
    organizer_id = Column(Integer, ForeignKey("users.id"))

class Event(Base):
    __tablename__ = "events"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    title = Column(String)
    start_time = Column(DateTime)
    end_time = Column(DateTime)
    required_skills = Column(String, default="")
    safety_reqs = Column(String, default="")

class Registration(Base):
    __tablename__ = "registrations"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    event_id = Column(Integer, ForeignKey("events.id"))
    status = Column(String, default="approved")
