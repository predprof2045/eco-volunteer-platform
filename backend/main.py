from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime
from passlib.context import CryptContext

import models
from database import engine, get_db

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Эко-Волонтёр Платформа")
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class UserCreate(BaseModel):
    email: str
    password: str
    full_name: str
    role: str = "volunteer"
    city: str = "Москва"
    skills: str = ""
    safety_clearances: str = ""

class UserLogin(BaseModel):
    email: str
    password: str

class ProjectCreate(BaseModel):
    title: str
    description: str
    city: str
    eco_metric_goal: str
    organizer_id: int

class EventCreate(BaseModel):
    project_id: int
    title: str
    start_time: datetime
    end_time: datetime
    required_skills: str = ""
    safety_reqs: str = ""

@app.post("/register")
def register(user: UserCreate, db: Session = Depends(get_db)):
    if db.query(models.User).filter(models.User.email == user.email).first():
        raise HTTPException(status_code=400, detail="Email уже зарегистрирован")
    db_user = models.User(
        email=user.email,
        hashed_password=pwd_context.hash(user.password),
        full_name=user.full_name,
        role=user.role,
        city=user.city,
        skills=user.skills,
        safety_clearances=user.safety_clearances
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return {"id": db_user.id, "full_name": db_user.full_name, "role": db_user.role}

@app.post("/login")
def login(data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == data.email).first()
    if not user or not pwd_context.verify(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Неверный логин или пароль")
    return {"id": user.id, "full_name": user.full_name, "role": user.role}

@app.post("/projects")
def create_project(proj: ProjectCreate, db: Session = Depends(get_db)):
    db_proj = models.Project(**proj.dict())
    db.add(db_proj)
    db.commit()
    db.refresh(db_proj)
    return db_proj

@app.get("/projects")
def list_projects(db: Session = Depends(get_db)):
    return db.query(models.Project).all()

@app.post("/events")
def create_event(ev: EventCreate, db: Session = Depends(get_db)):
    db_ev = models.Event(**ev.dict())
    db.add(db_ev)
    db.commit()
    db.refresh(db_ev)
    return db_ev

@app.get("/events")
def list_events(db: Session = Depends(get_db)):
    return db.query(models.Event).all()

@app.post("/events/{event_id}/register/{user_id}")
def register_for_event(event_id: int, user_id: int, db: Session = Depends(get_db)):
    target_event = db.query(models.Event).filter(models.Event.id == event_id).first()
    if not target_event:
        raise HTTPException(status_code=404, detail="Мероприятие не найдено")

    user_regs = db.query(models.Registration).filter(models.Registration.user_id == user_id).all()
    for reg in user_regs:
        existing_ev = db.query(models.Event).filter(models.Event.id == reg.event_id).first()
        if existing_ev and (target_event.start_time < existing_ev.end_time and target_event.end_time > existing_ev.start_time):
            raise HTTPException(status_code=409, detail=f"Конфликт расписания с '{existing_ev.title}'")

    new_reg = models.Registration(user_id=user_id, event_id=event_id)
    db.add(new_reg)
    db.commit()
    return {"message": "Волонтёр успешно записан"}

@app.get("/events/{event_id}/match")
def match_volunteers(event_id: int, db: Session = Depends(get_db)):
    event = db.query(models.Event).filter(models.Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Мероприятие не найдено")
    project = db.query(models.Project).filter(models.Project.id == event.project_id).first()

    req_skills = set(filter(None, event.required_skills.split(",")))
    req_safety = set(filter(None, event.safety_reqs.split(",")))

    volunteers = db.query(models.User).filter(models.User.role == "volunteer").all()
    candidates = []

    for v in volunteers:
        v_skills = set(filter(None, v.skills.split(",")))
        v_safety = set(filter(None, v.safety_clearances.split(",")))

        if not req_safety.issubset(v_safety) or not req_skills.issubset(v_skills):
            continue

        user_regs = db.query(models.Registration).filter(models.Registration.user_id == v.id).all()
        conflict = False
        for reg in user_regs:
            ex_ev = db.query(models.Event).filter(models.Event.id == reg.event_id).first()
            if ex_ev and (event.start_time < ex_ev.end_time and event.end_time > ex_ev.start_time):
                conflict = True
                break
        if conflict:
            continue

        geo_bonus = 20 if (project and v.city == project.city) else 0
        score = round(v.rating * 10 + v.experience_years * 5 + geo_bonus, 2)
        candidates.append({"id": v.id, "full_name": v.full_name, "score": score})

    return sorted(candidates, key=lambda x: x["score"], reverse=True)
